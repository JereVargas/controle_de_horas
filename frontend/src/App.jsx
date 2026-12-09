import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import { io } from "socket.io-client";
import { FERIADOS_INICIAIS } from "./feriadosPadrao";
import {
  DateRangePickerPopover,
  SingleDatePickerPopover,
  addDays,
  dateToISO,
  isoToDate,
} from "@/components/ui/date-picker-compact";
import { BatchDateSelector } from "@/components/ui/batch-date-selector";

// [CONFIGURAÇÃO]
const API_BASE_URL = "/api";
const API_URL_HORAS = `${API_BASE_URL}/horas`;
const API_URL_FUNCIONARIOS = `${API_BASE_URL}/funcionarios`;
const API_URL_FERIADOS = `${API_BASE_URL}/feriados`;
const API_URL_GERENTES = `${API_BASE_URL}/gerentes`;

const GERENTES_INICIAIS = [
  { id: 1, nome: "Marcos" },
  { id: 2, nome: "André e Zangão" },
  { id: 3, nome: "Osvaldo" },
  { id: 4, nome: "Oldair" },
  { id: 5, nome: "Douglas" },
  { id: 6, nome: "Alan" },
  { id: 7, nome: "Ramão" },
  { id: 8, nome: "Pivô" },
];

// Socket.io: usa proxy na mesma origem em produção (Nginx) ou porta 5000 no Vite dev
const SOCKET_URL =
  window.location.port === "5173"
    ? `http://${window.location.hostname}:5000`
    : window.location.origin;

const DIAS_SEMANA_NOMES = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

const PRESETS_PERIODO_GERAL = [
  {
    id: "today",
    label: "Hoje",
    getRange: (today) => ({ start: today, end: today }),
  },
  {
    id: "last7",
    label: "Últimos 7 dias",
    getRange: (today) => ({ start: addDays(today, -6), end: today }),
  },
  {
    id: "month",
    label: "Este mês",
    getRange: (today) => ({
      start: new Date(today.getFullYear(), today.getMonth(), 1),
      end: new Date(today.getFullYear(), today.getMonth() + 1, 0),
    }),
  },
  {
    id: "ciclo_atual",
    label: "Ciclo 28–27",
    getRange: (today) => ({
      start: new Date(today.getFullYear(), today.getMonth() - 1, 28),
      end: new Date(today.getFullYear(), today.getMonth(), 27),
    }),
  },
];

const PRESETS_RESUMO = [
  {
    id: "ciclo_fechado",
    label: "Ciclo fechado (28–27)",
    getRange: (today) => ({
      start: new Date(today.getFullYear(), today.getMonth() - 2, 28),
      end: new Date(today.getFullYear(), today.getMonth() - 1, 27),
    }),
  },
  {
    id: "ciclo_atual",
    label: "Ciclo atual (28–27)",
    getRange: (today) => ({
      start: new Date(today.getFullYear(), today.getMonth() - 1, 28),
      end: new Date(today.getFullYear(), today.getMonth(), 27),
    }),
  },
  {
    id: "month",
    label: "Este mês",
    getRange: (today) => ({
      start: new Date(today.getFullYear(), today.getMonth(), 1),
      end: new Date(today.getFullYear(), today.getMonth() + 1, 0),
    }),
  },
];

// --- Helpers de Data, Moeda, CPF e Tempo ---
const formatarDataParaInput = (date) => {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, "0");
  const dia = String(date.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
};

const normalizarDataISO = (dataVal) => {
  if (!dataVal) return "";
  if (typeof dataVal === "string") return dataVal.trim().split("T")[0];
  if (dataVal instanceof Date && !Number.isNaN(dataVal.getTime())) {
    return formatarDataParaInput(dataVal);
  }
  return "";
};

const formatarDataBR = (dataVal) => {
  const iso = normalizarDataISO(dataVal);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "--";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
};

const formatarDataParaNomeArquivo = (dataVal) => {
  const iso = normalizarDataISO(dataVal);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}-${mes}-${ano}`;
};

const montarSufixoPeriodoArquivo = (
  dataInicio,
  dataFim,
  datasRegistros = []
) => {
  let ini = normalizarDataISO(dataInicio);
  let fim = normalizarDataISO(dataFim);

  if (!ini && !fim && datasRegistros.length > 0) {
    const ordenadas = datasRegistros
      .map((d) => normalizarDataISO(d))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    if (ordenadas.length > 0) {
      ini = ordenadas[0];
      fim = ordenadas[ordenadas.length - 1];
    }
  }

  if (ini && fim) {
    return ini === fim
      ? `_${formatarDataParaNomeArquivo(ini)}`
      : `_${formatarDataParaNomeArquivo(ini)}_a_${formatarDataParaNomeArquivo(fim)}`;
  }
  if (ini) return `_a_partir_de_${formatarDataParaNomeArquivo(ini)}`;
  if (fim) return `_ate_${formatarDataParaNomeArquivo(fim)}`;
  return "";
};

const getDiaSemanaUTC = (dataVal) => {
  const iso = normalizarDataISO(dataVal);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return -1;
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
};

const somarDiasISO = (dataVal, dias) => {
  const iso = normalizarDataISO(dataVal);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [ano, mes, dia] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(ano, mes - 1, dia + dias));
  return dt.toISOString().split("T")[0];
};

const formatarMoeda = (valor) => {
  if (valor === null || valor === undefined || valor === "") return "R$ 0,00";
  const num = Number(valor);
  if (Number.isNaN(num)) return "R$ 0,00";
  return num.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
};

const formatarCPF = (valor) => {
  const digitos = String(valor || "")
    .replace(/\D/g, "")
    .slice(0, 11);
  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  if (digitos.length <= 9) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  }
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(
    6,
    9
  )}-${digitos.slice(9)}`;
};

const parseTime = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) {
    return null;
  }
  const [h, m] = timeStr.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
};

const formatarMinutos = (totalMinutos) => {
  const t = Math.round(totalMinutos);
  const h = Math.floor(t / 60);
  const m = t % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const getMinutosNoturnos = (inicioStr, fimStr) => {
  const inicioMin = parseTime(inicioStr);
  let fimMin = parseTime(fimStr);
  if (inicioMin === null || fimMin === null) return 0;
  if (fimMin < inicioMin) fimMin += 1440;
  const periodosNoturnos = [
    { inicio: 0, fim: 300 },
    { inicio: 1320, fim: 1440 },
    { inicio: 1440, fim: 1740 },
    { inicio: 2760, fim: 2880 },
  ];
  let minutosNoturnos = 0;
  for (const periodo of periodosNoturnos) {
    const inicioOverlap = Math.max(inicioMin, periodo.inicio);
    const fimOverlap = Math.min(fimMin, periodo.fim);
    if (inicioOverlap < fimOverlap) {
      minutosNoturnos += fimOverlap - inicioOverlap;
    }
  }
  return minutosNoturnos;
};

/**
 * Analisa e valida a consistência cronológica de um lançamento de turno:
 * - Trata 00:00 + 00:00 no almoço como "sem intervalo" (mantendo intervalos reais como 00:00 às 01:00)
 * - Verifica se o almoço está estritamente dentro da janela [Entrada, Saída] e na ordem correta
 */
const analisarTurno = ({ entrada, saida, entrada_almoco, saida_almoco }) => {
  const ent = entrada ? String(entrada).trim().substring(0, 5) : "";
  const sai = saida ? String(saida).trim().substring(0, 5) : "";
  let almIni = entrada_almoco
    ? String(entrada_almoco).trim().substring(0, 5)
    : "";
  let almFim = saida_almoco ? String(saida_almoco).trim().substring(0, 5) : "";

  // Se o usuário digitou 00:00 nos dois campos de almoço ("zerado"), trata como sem intervalo
  if (almIni === "00:00" && almFim === "00:00") {
    almIni = "";
    almFim = "";
  }

  if (!ent && !sai && !almIni && !almFim) {
    return { status: "vazio" };
  }

  if ((almIni && !almFim) || (!almIni && almFim)) {
    return {
      status: "invalido",
      erro: "Preencha tanto a Entrada Almoço quanto a Saída Almoço, ou deixe ambos em branco.",
    };
  }

  if ((almIni || almFim) && (!ent || !sai)) {
    return {
      status: "invalido",
      erro: "Informe Entrada e Saída quando houver horário de almoço.",
    };
  }

  const minEntrada = parseTime(ent);
  const minSaida = parseTime(sai);

  if (minEntrada === null || minSaida === null) {
    return { status: "incompleto" };
  }

  if (minEntrada === minSaida) {
    return {
      status: "invalido",
      erro: "O horário de Entrada e Saída não podem ser iguais.",
    };
  }

  const tEntrada = minEntrada;
  const viraDiaSeguinte = minSaida < tEntrada;
  const tSaida = viraDiaSeguinte ? minSaida + 1440 : minSaida;

  const temAlmoco = Boolean(almIni && almFim);
  let totalMinutosDia = 0;
  let minutosIntervalo = 0;

  if (!temAlmoco) {
    totalMinutosDia = tSaida - tEntrada;
  } else {
    const minAlmIni = parseTime(almIni);
    const minAlmFim = parseTime(almFim);
    if (minAlmIni === null || minAlmFim === null) {
      return {
        status: "invalido",
        erro: "Horário de almoço inválido.",
      };
    }
    if (minAlmIni === minAlmFim) {
      return {
        status: "invalido",
        erro: "Os horários de início e fim do almoço não podem ser iguais. Deixe em branco se não houve intervalo.",
      };
    }

    const tAlmIni = minAlmIni < tEntrada ? minAlmIni + 1440 : minAlmIni;
    const tAlmFim = minAlmFim < tAlmIni ? minAlmFim + 1440 : minAlmFim;

    if (!(tEntrada < tAlmIni && tAlmIni < tAlmFim && tAlmFim < tSaida)) {
      return {
        status: "invalido",
        erro: "O intervalo de almoço está fora da ordem cronológica entre a Entrada e a Saída.",
      };
    }

    minutosIntervalo = tAlmFim - tAlmIni;
    totalMinutosDia = tAlmIni - tEntrada + (tSaida - tAlmFim);
  }

  const minutosNoturnosDoDia = !temAlmoco
    ? getMinutosNoturnos(ent, sai)
    : getMinutosNoturnos(ent, almIni) + getMinutosNoturnos(almFim, sai);

  const minutosDiurnosDoDia = Math.max(
    0,
    totalMinutosDia - minutosNoturnosDoDia
  );

  return {
    status: "ok",
    temAlmoco,
    almocoInicioLimpo: temAlmoco ? almIni : null,
    almocoFimLimpo: temAlmoco ? almFim : null,
    totalMinutosDia,
    minutosNoturnosDoDia,
    minutosDiurnosDoDia,
    minutosIntervalo,
    viraDiaSeguinte,
  };
};

// --- Input com Lista Completa ao Clicar e Busca ao Digitar ---
const ComboboxInput = React.forwardRef(function ComboboxInput(
  { id, name, value, onValueChange, options, placeholder, nextRef },
  ref
) {
  const [aberto, setAberto] = useState(false);
  const [filtrandoPorDigitacao, setFiltrandoPorDigitacao] = useState(false);
  const [indiceDestacado, setIndiceDestacado] = useState(-1);
  const containerRef = useRef(null);
  const innerInputRef = useRef(null);

  const setInputRefs = useCallback(
    (el) => {
      innerInputRef.current = el;
      if (typeof ref === "function") {
        ref(el);
      } else if (ref) {
        ref.current = el;
      }
    },
    [ref]
  );

  useEffect(() => {
    const handleClickFora = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setAberto(false);
        setFiltrandoPorDigitacao(false);
      }
    };
    document.addEventListener("mousedown", handleClickFora);
    return () => document.removeEventListener("mousedown", handleClickFora);
  }, []);

  const opcoesVisiveis = useMemo(() => {
    if (!filtrandoPorDigitacao || !String(value || "").trim()) {
      return options;
    }
    const termo = String(value).toLowerCase();
    return options.filter((opt) => opt.toLowerCase().includes(termo));
  }, [options, value, filtrandoPorDigitacao]);

  const selecionarOpcao = (opcao, avancarFoco = false) => {
    onValueChange(opcao);
    setAberto(false);
    setFiltrandoPorDigitacao(false);
    setIndiceDestacado(-1);
    if (avancarFoco && nextRef && nextRef.current) {
      nextRef.current.focus();
    }
  };

  const abrirListaCompleta = () => {
    setFiltrandoPorDigitacao(false);
    setAberto(true);
    const idxAtual = options.findIndex((opt) => opt === value);
    setIndiceDestacado(idxAtual >= 0 ? idxAtual : -1);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!aberto) {
        abrirListaCompleta();
        return;
      }
      setIndiceDestacado((prev) =>
        opcoesVisiveis.length === 0 ? -1 : (prev + 1) % opcoesVisiveis.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberto) {
        abrirListaCompleta();
        return;
      }
      setIndiceDestacado((prev) =>
        opcoesVisiveis.length === 0
          ? -1
          : (prev - 1 + opcoesVisiveis.length) % opcoesVisiveis.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (
        aberto &&
        indiceDestacado >= 0 &&
        indiceDestacado < opcoesVisiveis.length
      ) {
        selecionarOpcao(opcoesVisiveis[indiceDestacado], true);
        return;
      }
      if (aberto && filtrandoPorDigitacao && opcoesVisiveis.length === 1) {
        selecionarOpcao(opcoesVisiveis[0], true);
        return;
      }
      setAberto(false);
      setFiltrandoPorDigitacao(false);
      if (nextRef && nextRef.current) {
        nextRef.current.focus();
      }
    } else if (e.key === "Escape") {
      setAberto(false);
      setFiltrandoPorDigitacao(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          type="text"
          id={id}
          name={name}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          ref={setInputRefs}
          onFocus={abrirListaCompleta}
          onClick={abrirListaCompleta}
          onChange={(e) => {
            setFiltrandoPorDigitacao(true);
            setAberto(true);
            setIndiceDestacado(0);
            onValueChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className="w-full p-2 pr-14 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {value && (
            <button
              type="button"
              tabIndex={-1}
              title="Limpar seleção"
              onMouseDown={(e) => {
                e.preventDefault();
                onValueChange("");
                setFiltrandoPorDigitacao(false);
                setAberto(true);
                setIndiceDestacado(-1);
                if (innerInputRef.current) innerInputRef.current.focus();
              }}
              className="px-1.5 py-0.5 text-gray-400 hover:text-gray-700 text-sm leading-none"
            >
              ✕
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            title="Mostrar todos"
            onMouseDown={(e) => {
              e.preventDefault();
              if (aberto && !filtrandoPorDigitacao) {
                setAberto(false);
              } else {
                abrirListaCompleta();
                if (innerInputRef.current) innerInputRef.current.focus();
              }
            }}
            className="px-1 py-0.5 text-gray-400 hover:text-gray-700 text-xs leading-none"
          >
            ▼
          </button>
        </div>
      </div>

      {aberto && (
        <ul className="absolute z-30 mt-1 w-full max-h-60 overflow-y-auto bg-white border border-gray-300 rounded-md shadow-lg py-1">
          {opcoesVisiveis.length === 0 ? (
            <li className="px-3 py-2 text-sm text-gray-400">
              Nenhuma opção encontrada
            </li>
          ) : (
            opcoesVisiveis.map((opcao, idx) => {
              const selecionado = opcao === value;
              const destacado = idx === indiceDestacado;
              return (
                <li
                  key={opcao}
                  onMouseEnter={() => setIndiceDestacado(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selecionarOpcao(opcao, Boolean(nextRef));
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer flex justify-between items-center ${
                    destacado
                      ? "bg-blue-600 text-white"
                      : selecionado
                      ? "bg-blue-50 text-blue-700 font-medium"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <span>{opcao}</span>
                  {selecionado && (
                    <span
                      className={`text-xs ${
                        destacado ? "text-blue-100" : "text-blue-600"
                      }`}
                    >
                      ✓
                    </span>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
});

// --- Componente de Navegação ---
function NavTabs({ view, setView }) {
  const getButtonClass = (viewName) =>
    `px-4 py-2 font-medium rounded-t-lg focus:outline-none ${
      view === viewName
        ? "bg-blue-600 text-white"
        : "bg-white text-blue-600 hover:bg-gray-100"
    }`;

  return (
    <div className="flex border-b border-gray-300 mb-6">
      <button
        onClick={() => setView("registros")}
        className={getButtonClass("registros")}
      >
        Lançar Horas
      </button>
      <button
        onClick={() => setView("resumo")}
        className={getButtonClass("resumo")}
      >
        Resumo de Horas
      </button>
      <button
        onClick={() => setView("cadastro")}
        className={getButtonClass("cadastro")}
      >
        Cadastro
      </button>
    </div>
  );
}

// --- Componente do Formulário (Lançamento) ---
function Form({
  onRegistroAdicionado,
  registroEmEdicao,
  setRegistroEmEdicao,
  registros,
  funcionarios,
  gerentes,
  feriadosSet,
}) {
  const initialState = {
    gerente: "",
    funcionario: "",
    data: "",
    entrada: "",
    saida: "",
    entrada_almoco: "",
    saida_almoco: "",
  };
  const isEditing = Boolean(registroEmEdicao);
  const [formData, setFormData] = useState(() =>
    registroEmEdicao
      ? {
          gerente: registroEmEdicao.gerente || "",
          funcionario: registroEmEdicao.funcionario || "",
          data: normalizarDataISO(registroEmEdicao.data),
          entrada: registroEmEdicao.entrada
            ? String(registroEmEdicao.entrada).substring(0, 5)
            : "",
          saida: registroEmEdicao.saida
            ? String(registroEmEdicao.saida).substring(0, 5)
            : "",
          entrada_almoco: registroEmEdicao.entrada_almoco
            ? String(registroEmEdicao.entrada_almoco).substring(0, 5)
            : "",
          saida_almoco: registroEmEdicao.saida_almoco
            ? String(registroEmEdicao.saida_almoco).substring(0, 5)
            : "",
        }
      : initialState
  );

  // Refs
  const gerenteRef = useRef(null);
  const funcionarioRef = useRef(null);
  const dataRef = useRef(null);
  const entradaRef = useRef(null);
  const entradaAlmocoRef = useRef(null);
  const saidaAlmocoRef = useRef(null);
  const saidaRef = useRef(null);
  const submitButtonRef = useRef(null);

  const [salvando, setSalvando] = useState(false);
  const [modoLancamento, setModoLancamento] = useState("unico"); // "unico" | "remessa"
  const [remessaInicio, setRemessaInicio] = useState("");
  const [remessaFim, setRemessaFim] = useState("");
  const [ignorarSabados, setIgnorarSabados] = useState(true);
  const [ignorarDomingos, setIgnorarDomingos] = useState(true);
  const [ignorarFeriados, setIgnorarFeriados] = useState(true);
  const [ajustesManuaisRemessa, setAjustesManuaisRemessa] = useState({});

  const emModoRemessa = !isEditing && modoLancamento === "remessa";

  const nomesFuncionarios = useMemo(() => {
    const ativos = funcionarios
      .filter((f) => f.ativo !== false)
      .map((f) => f.nome);
    if (
      isEditing &&
      registroEmEdicao?.funcionario &&
      !ativos.includes(registroEmEdicao.funcionario)
    ) {
      ativos.push(registroEmEdicao.funcionario);
    }
    return ativos;
  }, [funcionarios, isEditing, registroEmEdicao]);

  // Datas que já possuem lançamento para o funcionário selecionado (evita colisão na remessa)
  const datasJaLancadasFuncionario = useMemo(() => {
    const set = new Set();
    if (!formData.funcionario || !Array.isArray(registros)) return set;
    const funcSelecionado = funcionarios.find(
      (f) => f.nome === formData.funcionario
    );
    const nomeAlvo = formData.funcionario.trim().toLowerCase();

    registros.forEach((r) => {
      const iso = normalizarDataISO(r.data);
      if (!iso) return;
      const mesmoId =
        funcSelecionado &&
        r.funcionario_id &&
        Number(r.funcionario_id) === Number(funcSelecionado.id);
      const mesmoNome =
        String(r.funcionario || "").trim().toLowerCase() === nomeAlvo;
      if (mesmoId || mesmoNome) {
        set.add(iso);
      }
    });
    return set;
  }, [formData.funcionario, registros, funcionarios]);

  // Calcula o conjunto final de datas selecionadas na remessa
  const datasSelecionadasRemessaSet = useMemo(() => {
    const selecionadas = new Set();
    const iniDt = isoToDate(remessaInicio);
    const fimDt = isoToDate(remessaFim);

    if (iniDt && fimDt) {
      const start = fimDt < iniDt ? fimDt : iniDt;
      const end = fimDt < iniDt ? iniDt : fimDt;
      let cur = start;
      let guard = 0;
      while (cur <= end && guard < 367) {
        const iso = dateToISO(cur);
        const dow = cur.getDay();
        const pularDom = ignorarDomingos && dow === 0;
        const pularSab = ignorarSabados && dow === 6;
        const pularFer = ignorarFeriados && feriadosSet.has(iso);
        if (!pularDom && !pularSab && !pularFer) {
          selecionadas.add(iso);
        }
        cur = addDays(cur, 1);
        guard += 1;
      }
    }

    Object.entries(ajustesManuaisRemessa).forEach(([iso, incluir]) => {
      if (incluir) {
        selecionadas.add(iso);
      } else {
        selecionadas.delete(iso);
      }
    });

    datasJaLancadasFuncionario.forEach((iso) => selecionadas.delete(iso));
    return selecionadas;
  }, [
    remessaInicio,
    remessaFim,
    ignorarSabados,
    ignorarDomingos,
    ignorarFeriados,
    feriadosSet,
    ajustesManuaisRemessa,
    datasJaLancadasFuncionario,
  ]);

  // Detecta antecipadamente se já existe lançamento para o mesmo funcionário e data
  const registroDuplicadoExistente = useMemo(() => {
    if (!formData.funcionario || !formData.data || !Array.isArray(registros)) {
      return null;
    }
    const funcSelecionado = funcionarios.find(
      (f) => f.nome === formData.funcionario
    );
    const nomeAlvo = formData.funcionario.trim().toLowerCase();
    return (
      registros.find((r) => {
        if (isEditing && Number(r.id) === Number(registroEmEdicao.id)) {
          return false;
        }
        if (normalizarDataISO(r.data) !== formData.data) return false;
        if (
          funcSelecionado &&
          r.funcionario_id &&
          Number(r.funcionario_id) === Number(funcSelecionado.id)
        ) {
          return true;
        }
        return String(r.funcionario || "").trim().toLowerCase() === nomeAlvo;
      }) || null
    );
  }, [
    formData.funcionario,
    formData.data,
    registros,
    funcionarios,
    isEditing,
    registroEmEdicao,
  ]);

  // Regra Visual: Data Vermelha no FDS/Feriado
  const isDateWarning = useMemo(() => {
    if (!formData.data) return false;
    const day = getDiaSemanaUTC(formData.data);
    return day === 0 || day === 6 || feriadosSet.has(formData.data);
  }, [formData.data, feriadosSet]);

  const analiseHorario = useMemo(
    () =>
      analisarTurno({
        entrada: formData.entrada,
        saida: formData.saida,
        entrada_almoco: formData.entrada_almoco,
        saida_almoco: formData.saida_almoco,
      }),
    [
      formData.entrada,
      formData.saida,
      formData.entrada_almoco,
      formData.saida_almoco,
    ]
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleKeyDown = (e, nextRef) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (nextRef && nextRef.current) nextRef.current.focus();
    }
  };

  const handleLimpar = () => {
    setFormData(initialState);
    setRemessaInicio("");
    setRemessaFim("");
    setAjustesManuaisRemessa({});
    setRegistroEmEdicao(null);
    if (gerenteRef.current) gerenteRef.current.focus();
  };

  const handleDesmarcarTodosRemessa = () => {
    const iniDt = isoToDate(remessaInicio);
    const fimDt = isoToDate(remessaFim);
    const novosAjustes = { ...ajustesManuaisRemessa };
    if (iniDt && fimDt) {
      const start = fimDt < iniDt ? fimDt : iniDt;
      const end = fimDt < iniDt ? iniDt : fimDt;
      let cur = start;
      let guard = 0;
      while (cur <= end && guard < 367) {
        novosAjustes[dateToISO(cur)] = false;
        cur = addDays(cur, 1);
        guard += 1;
      }
    }
    Object.keys(novosAjustes).forEach((k) => {
      novosAjustes[k] = false;
    });
    setAjustesManuaisRemessa(novosAjustes);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (salvando) return;

    if (!formData.gerente || !formData.funcionario) {
      alert("Gerente e Funcionário são obrigatórios.");
      return;
    }

    if (!emModoRemessa && !formData.data) {
      alert("Gerente, Funcionário e Data são obrigatórios.");
      return;
    }

    const datasRemessaArray = Array.from(datasSelecionadasRemessaSet).sort();
    if (emModoRemessa && datasRemessaArray.length === 0) {
      alert(
        "Selecione um período e mantenha ao menos um dia marcado no calendário para lançar em remessa."
      );
      return;
    }

    // Regra: Validação de Nome Rigorosa
    const gerenteValido = gerentes.includes(formData.gerente);
    const funcionarioEncontrado = funcionarios.find(
      (f) => f.nome === formData.funcionario
    );

    if (!gerenteValido) {
      alert(
        `O gerente "${formData.gerente}" não é válido. Selecione da lista.`
      );
      if (gerenteRef.current) gerenteRef.current.focus();
      return;
    }
    if (!funcionarioEncontrado) {
      alert(
        `O funcionário "${formData.funcionario}" não existe. Selecione da lista.`
      );
      if (funcionarioRef.current) funcionarioRef.current.focus();
      return;
    }
    if (!isEditing && funcionarioEncontrado.ativo === false) {
      alert(
        `O funcionário "${funcionarioEncontrado.nome}" está INATIVO. Reative o cadastro dele na aba Cadastro antes de lançar novas horas.`
      );
      if (funcionarioRef.current) funcionarioRef.current.focus();
      return;
    }

    if (analiseHorario.status === "invalido") {
      alert(analiseHorario.erro);
      return;
    }

    if (analiseHorario.status === "ok") {
      if (analiseHorario.totalMinutosDia > 960) {
        const confirmar = window.confirm(
          `Atenção: Este lançamento totaliza ${formatarMinutos(
            analiseHorario.totalMinutosDia
          )} horas trabalhadas${
            analiseHorario.viraDiaSeguinte ? " (virando para o dia seguinte)" : ""
          }.\n\nVerifique se a Saída está no formato 24h (ex: 17:00 em vez de 05:00). Deseja salvar mesmo assim?`
        );
        if (!confirmar) return;
      } else if (analiseHorario.minutosIntervalo > 360) {
        const confirmar = window.confirm(
          `Atenção: O intervalo de almoço informado tem ${formatarMinutos(
            analiseHorario.minutosIntervalo
          )} de duração. Deseja salvar mesmo assim?`
        );
        if (!confirmar) return;
      }
    }

    if (emModoRemessa && (!formData.entrada || !formData.saida)) {
      alert(
        "No lançamento em remessa, informe ao menos o horário de Entrada e de Saída."
      );
      if (!formData.entrada && entradaRef.current) entradaRef.current.focus();
      else if (saidaRef.current) saidaRef.current.focus();
      return;
    }

    const almocoZerado =
      formData.entrada_almoco === "00:00" && formData.saida_almoco === "00:00";

    const horariosNormalizados = {
      entrada: formData.entrada || null,
      saida: formData.saida || null,
      entrada_almoco: almocoZerado ? null : formData.entrada_almoco || null,
      saida_almoco: almocoZerado ? null : formData.saida_almoco || null,
    };

    setSalvando(true);
    try {
      if (isEditing) {
        await axios.put(`${API_URL_HORAS}/${registroEmEdicao.id}`, {
          ...formData,
          funcionario_id: funcionarioEncontrado.id,
          funcionario: funcionarioEncontrado.nome,
          ...horariosNormalizados,
        });
        setRegistroEmEdicao(null);
        setFormData(initialState);
      } else if (emModoRemessa) {
        await axios.post(`${API_URL_HORAS}/lote`, {
          gerente: formData.gerente,
          funcionario_id: funcionarioEncontrado.id,
          funcionario: funcionarioEncontrado.nome,
          datas: datasRemessaArray,
          ...horariosNormalizados,
        });
        setAjustesManuaisRemessa({});
      } else {
        await axios.post(API_URL_HORAS, {
          ...formData,
          funcionario_id: funcionarioEncontrado.id,
          funcionario: funcionarioEncontrado.nome,
          ...horariosNormalizados,
        });

        // Regra: Lançamento em Lote (D+1)
        const proximoDia = somarDiasISO(formData.data, 1);
        setFormData((prev) => ({ ...prev, data: proximoDia }));
        if (dataRef.current) dataRef.current.focus();
      }
      if (onRegistroAdicionado) onRegistroAdicionado();
    } catch (error) {
      console.error("Erro ao salvar:", error);
      const msg =
        error.response?.data?.message || "Falha ao salvar registro.";
      alert(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-semibold text-gray-700">
            {isEditing ? "Editar Registro" : "Novo Registro de Horas"}
          </h2>
          {!isEditing && (
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1">
              <button
                type="button"
                onClick={() => setModoLancamento("unico")}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                  modoLancamento === "unico"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Dia Único
              </button>
              <button
                type="button"
                onClick={() => setModoLancamento("remessa")}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                  modoLancamento === "remessa"
                    ? "bg-violet-600 text-white shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Lançar em Remessa
              </button>
            </div>
          )}
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={handleLimpar}
            className="text-sm text-gray-500 hover:text-red-600 underline"
          >
            Limpar Formulário
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label
              htmlFor="gerente"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Gerente
            </label>
            <ComboboxInput
              id="gerente"
              name="gerente"
              value={formData.gerente}
              onValueChange={(val) =>
                setFormData((prev) => ({ ...prev, gerente: val }))
              }
              options={gerentes}
              placeholder="Selecione ou digite o gerente..."
              ref={gerenteRef}
              nextRef={funcionarioRef}
            />
          </div>
          <div>
            <label
              htmlFor="funcionario"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Funcionário
            </label>
            <ComboboxInput
              id="funcionario"
              name="funcionario"
              value={formData.funcionario}
              onValueChange={(val) =>
                setFormData((prev) => ({ ...prev, funcionario: val }))
              }
              options={nomesFuncionarios}
              placeholder="Selecione ou digite o funcionário..."
              ref={funcionarioRef}
              nextRef={emModoRemessa ? entradaRef : dataRef}
            />
          </div>
        </div>

        {emModoRemessa ? (
          <BatchDateSelector
            startDate={remessaInicio}
            endDate={remessaFim}
            onChangeRange={(ini, fim) => {
              setRemessaInicio(ini);
              setRemessaFim(fim);
              setAjustesManuaisRemessa({});
            }}
            ignoreSaturdays={ignorarSabados}
            onChangeIgnoreSaturdays={(val) => {
              setIgnorarSabados(val);
              setAjustesManuaisRemessa({});
            }}
            ignoreSundays={ignorarDomingos}
            onChangeIgnoreSundays={(val) => {
              setIgnorarDomingos(val);
              setAjustesManuaisRemessa({});
            }}
            ignoreHolidays={ignorarFeriados}
            onChangeIgnoreHolidays={(val) => {
              setIgnorarFeriados(val);
              setAjustesManuaisRemessa({});
            }}
            selectedDatesSet={datasSelecionadasRemessaSet}
            existingDatesSet={datasJaLancadasFuncionario}
            holidaysSet={feriadosSet}
            onToggleDate={(iso, proximoEstado) =>
              setAjustesManuaisRemessa((prev) => ({
                ...prev,
                [iso]: proximoEstado,
              }))
            }
            onResetManual={() => setAjustesManuaisRemessa({})}
            onClearAllSelection={handleDesmarcarTodosRemessa}
            hasManualOverrides={Object.keys(ajustesManuaisRemessa).length > 0}
            presets={PRESETS_PERIODO_GERAL}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label
                htmlFor="data"
                className={`block text-sm font-medium mb-1 ${
                  isDateWarning ? "text-red-600 font-bold" : "text-gray-600"
                }`}
              >
                Data {isDateWarning && "(Fim de Semana / Feriado)"}
              </label>
              <SingleDatePickerPopover
                id="data"
                value={formData.data}
                onChange={(novaData) =>
                  setFormData((prev) => ({ ...prev, data: novaData }))
                }
                holidays={feriadosSet}
                isWarning={isDateWarning}
                placeholder="Selecionar data..."
                ref={dataRef}
                nextRef={entradaRef}
              />
              {registroDuplicadoExistente && (
                <div className="mt-1 text-xs text-amber-700 bg-amber-50 border border-amber-300 rounded px-2 py-1">
                  Já existe lançamento nesta data.{" "}
                  <button
                    type="button"
                    onClick={() =>
                      setRegistroEmEdicao(registroDuplicadoExistente)
                    }
                    className="font-semibold text-blue-700 underline hover:text-blue-900"
                  >
                    Editar existente
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div>
            <label
              htmlFor="entrada"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Entrada
            </label>
            <input
              type="time"
              id="entrada"
              name="entrada"
              value={formData.entrada}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              ref={entradaRef}
              onKeyDown={(e) => handleKeyDown(e, entradaAlmocoRef)}
            />
          </div>
          <div>
            <label
              htmlFor="entrada_almoco"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Entrada Almoço
            </label>
            <input
              type="time"
              id="entrada_almoco"
              name="entrada_almoco"
              value={formData.entrada_almoco}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              ref={entradaAlmocoRef}
              onKeyDown={(e) => handleKeyDown(e, saidaAlmocoRef)}
            />
          </div>
          <div>
            <label
              htmlFor="saida_almoco"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Saída Almoço
            </label>
            <input
              type="time"
              id="saida_almoco"
              name="saida_almoco"
              value={formData.saida_almoco}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              ref={saidaAlmocoRef}
              onKeyDown={(e) => handleKeyDown(e, saidaRef)}
            />
          </div>
          <div>
            <label
              htmlFor="saida"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Saída
            </label>
            <input
              type="time"
              id="saida"
              name="saida"
              value={formData.saida}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              ref={saidaRef}
              onKeyDown={(e) => handleKeyDown(e, submitButtonRef)}
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="text-xs">
            {analiseHorario.status === "invalido" && (
              <span className="inline-block px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-medium">
                {analiseHorario.erro}
              </span>
            )}
            {analiseHorario.status === "ok" && (
              <span
                className={`inline-block px-3 py-1.5 rounded-lg border font-medium ${
                  analiseHorario.totalMinutosDia > 960
                    ? "bg-amber-50 border-amber-300 text-amber-800"
                    : "bg-gray-50 border-gray-200 text-gray-700"
                }`}
              >
                Total calculado:{" "}
                <strong>
                  {formatarMinutos(analiseHorario.totalMinutosDia)}
                </strong>{" "}
                ({formatarMinutos(analiseHorario.minutosDiurnosDoDia)} diurnas
                {analiseHorario.minutosNoturnosDoDia > 0 &&
                  ` • ${formatarMinutos(
                    Math.min(analiseHorario.minutosNoturnosDoDia, 420)
                  )} noturnas`}
                {!analiseHorario.temAlmoco && " • sem intervalo"}
                {analiseHorario.viraDiaSeguinte && " • vira o dia"})
              </span>
            )}
          </div>
          <div className="flex justify-end gap-4 ml-auto">
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  setRegistroEmEdicao(null);
                  setFormData(initialState);
                }}
                className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              ref={submitButtonRef}
              disabled={
                salvando ||
                (emModoRemessa && datasSelecionadasRemessaSet.size === 0)
              }
              className={`px-6 py-2 text-white rounded-md disabled:opacity-50 ${
                emModoRemessa
                  ? "bg-violet-600 hover:bg-violet-700"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {salvando
                ? "Salvando..."
                : isEditing
                ? "Salvar Alterações"
                : emModoRemessa
                ? `Lançar ${datasSelecionadasRemessaSet.size} ${
                    datasSelecionadasRemessaSet.size === 1
                      ? "Dia em Remessa"
                      : "Dias em Remessa"
                  }`
                : "Adicionar Registro"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// --- Componente da Tabela (Registros Recentes + Filtro Funcionário/Data + Exportar Excel) ---
function Tabela({ registros, onEdit, onDelete, feriadosSet }) {
  const [filtro, setFiltro] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [limiteExibicao, setLimiteExibicao] = useState(30);

  const formatTime = (time) => (!time ? "--" : String(time).substring(0, 5));

  // Lista única para o filtro de funcionários
  const funcionariosComRegistros = useMemo(() => {
    return [...new Set(registros.map((r) => r.funcionario).filter(Boolean))].sort();
  }, [registros]);

  const registrosFiltrados = useMemo(() => {
    return registros.filter((reg) => {
      if (
        filtro &&
        !String(reg.funcionario || "")
          .toLowerCase()
          .includes(filtro.toLowerCase())
      ) {
        return false;
      }
      const dataRegStr = normalizarDataISO(reg.data);
      if (dataInicio && dataRegStr < dataInicio) return false;
      if (dataFim && dataRegStr > dataFim) return false;
      return true;
    });
  }, [registros, filtro, dataInicio, dataFim]);

  const registrosExibidos = registrosFiltrados.slice(0, limiteExibicao);
  const temFiltrosAtivos = Boolean(filtro || dataInicio || dataFim);

  const handleLimparFiltros = () => {
    setFiltro("");
    setDataInicio("");
    setDataFim("");
    setLimiteExibicao(30);
  };

  // Exporta para Excel respeitando exatamente os filtros ativos (funcionário + período)
  const handleExport = () => {
    const dataParaExportar = registrosFiltrados.map((reg) => ({
      Funcionário: reg.funcionario || "--",
      Data: formatarDataBR(reg.data),
      Entrada: formatTime(reg.entrada),
      "Almoço (Início)": formatTime(reg.entrada_almoco),
      "Almoço (Fim)": formatTime(reg.saida_almoco),
      Saída: formatTime(reg.saida),
      Gerente: reg.gerente || "--",
    }));

    const ws = XLSX.utils.json_to_sheet(dataParaExportar);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Registros de Horas");
    const sufixoPeriodo = montarSufixoPeriodoArquivo(
      dataInicio,
      dataFim,
      registrosFiltrados.map((r) => r.data)
    );
    XLSX.writeFile(wb, `RegistrosHoras${sufixoPeriodo}.xlsx`);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mt-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-5 gap-4">
        <h2 className="text-2xl font-semibold text-gray-700">
          Registros Recentes
        </h2>
        <button
          type="button"
          onClick={handleExport}
          disabled={registrosFiltrados.length === 0}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Exportar Excel
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Funcionário
          </label>
          <ComboboxInput
            id="filtro-funcionario"
            name="filtro-funcionario"
            placeholder="Filtrar ou selecionar funcionário..."
            value={filtro}
            onValueChange={(val) => {
              setFiltro(val);
              setLimiteExibicao(30);
            }}
            options={funcionariosComRegistros}
          />
        </div>

        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Período
            </label>
            <DateRangePickerPopover
              startDate={dataInicio}
              endDate={dataFim}
              onChangeRange={(inicio, fim) => {
                setDataInicio(inicio);
                setDataFim(fim);
                setLimiteExibicao(30);
              }}
              presets={PRESETS_PERIODO_GERAL}
              holidays={feriadosSet}
              placeholder="Filtrar por período..."
              allowClear
            />
          </div>
          {temFiltrosAtivos && (
            <button
              type="button"
              onClick={handleLimparFiltros}
              className="px-3 py-2 text-sm text-gray-600 bg-gray-100 border border-gray-300 rounded-xl hover:bg-gray-200 whitespace-nowrap"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {[
                "Funcionário",
                "Data",
                "Entrada",
                "Almoço (Início)",
                "Almoço (Fim)",
                "Saída",
                "Gerente",
                "Ações",
              ].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {registrosExibidos.length === 0 && (
              <tr>
                <td colSpan="8" className="px-4 py-4 text-center text-gray-500">
                  Nenhum registro encontrado.
                </td>
              </tr>
            )}
            {registrosExibidos.map((reg) => (
              <tr key={reg.id} className="hover:bg-gray-50">
                <td className="px-4 py-4 text-sm font-medium text-gray-900">
                  {reg.funcionario}
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  {formatarDataBR(reg.data)}
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  {formatTime(reg.entrada)}
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  {formatTime(reg.entrada_almoco)}
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  {formatTime(reg.saida_almoco)}
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  {formatTime(reg.saida)}
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  {reg.gerente}
                </td>
                <td className="px-4 py-4 text-sm font-medium">
                  <button
                    onClick={() => onEdit(reg)}
                    className="text-blue-600 hover:text-blue-800 mr-3"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => onDelete(reg.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-gray-500">
        <span>
          Mostrando {registrosExibidos.length} de {registrosFiltrados.length}{" "}
          registros encontrados (o Excel exporta todos os{" "}
          {registrosFiltrados.length} filtrados).
        </span>
        {registrosFiltrados.length > limiteExibicao && (
          <button
            type="button"
            onClick={() => setLimiteExibicao((prev) => prev + 50)}
            className="text-blue-600 hover:text-blue-800 font-medium underline"
          >
            Mostrar mais registros
          </button>
        )}
      </div>
    </div>
  );
}

// --- Componente de Cadastro de Funcionários ---
function CadastroFuncionariosView({ funcionarios, onFuncionariosChange }) {
  const initialState = {
    nome: "",
    cpf: "",
    funcao: "",
    salario: "",
    insalubridade: false,
  };
  const [formData, setFormData] = useState(initialState);
  const [editFuncId, setEditFuncId] = useState(null);
  const [filtroStatus, setFiltroStatus] = useState("todos");

  const contagemStatus = useMemo(() => {
    const ativos = funcionarios.filter((f) => f.ativo !== false).length;
    const inativos = funcionarios.length - ativos;
    return { todos: funcionarios.length, ativos, inativos };
  }, [funcionarios]);

  const funcionariosExibidos = useMemo(() => {
    if (filtroStatus === "ativos") {
      return funcionarios.filter((f) => f.ativo !== false);
    }
    if (filtroStatus === "inativos") {
      return funcionarios.filter((f) => f.ativo === false);
    }
    return funcionarios;
  }, [funcionarios, filtroStatus]);

  // Refs
  const nomeRef = useRef(null);
  const cpfRef = useRef(null);
  const funcaoRef = useRef(null);
  const salarioRef = useRef(null);
  const insalubridadeRef = useRef(null);
  const submitButtonRef = useRef(null);

  const handleKeyDown = (e, nextRef) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (nextRef && nextRef.current) nextRef.current.focus();
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "cpf") {
      setFormData((prev) => ({
        ...prev,
        cpf: formatarCPF(value),
      }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleEdit = (func) => {
    setFormData({
      nome: func.nome || "",
      cpf: func.cpf || "",
      funcao: func.funcao || "",
      salario:
        func.salario !== null && func.salario !== undefined ? func.salario : "",
      insalubridade: Boolean(func.insalubridade),
    });
    setEditFuncId(func.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setFormData(initialState);
    setEditFuncId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nome.trim() || !formData.cpf.trim()) {
      alert("Nome e CPF são obrigatórios.");
      return;
    }

    const payload = {
      ...formData,
      nome: formData.nome.trim(),
      cpf: formData.cpf.trim(),
      funcao: formData.funcao.trim(),
      salario: formData.salario === "" ? 0 : Number(formData.salario),
    };

    try {
      if (editFuncId) {
        await axios.put(`${API_URL_FUNCIONARIOS}/${editFuncId}`, payload);
      } else {
        await axios.post(API_URL_FUNCIONARIOS, payload);
      }
      onFuncionariosChange();
      setFormData(initialState);
      setEditFuncId(null);
    } catch (error) {
      if (
        !editFuncId &&
        error.response?.status === 409 &&
        error.response?.data?.code === "FUNCIONARIO_INATIVO" &&
        error.response?.data?.funcionario
      ) {
        const inativo = error.response.data.funcionario;
        const confirmarReadmissao = window.confirm(
          `O funcionário "${inativo.nome}" (CPF ${inativo.cpf}) já consta no banco de dados como INATIVO.\n\nDeseja realizar a READMISSÃO (reativar o mesmo cadastro e vínculo de histórico, atualizando função, salário e insalubridade)?`
        );
        if (confirmarReadmissao) {
          try {
            await axios.put(`${API_URL_FUNCIONARIOS}/${inativo.id}`, {
              ...payload,
              ativo: true,
            });
            onFuncionariosChange();
            setFormData(initialState);
            setEditFuncId(null);
            return;
          } catch (errReativar) {
            alert(
              errReativar.response?.data?.message ||
                "Erro ao reativar funcionário."
            );
            return;
          }
        }
        return;
      }

      const msg =
        error.response?.data?.message || "Erro ao salvar funcionário.";
      alert(msg);
    }
  };

  const handleToggleAtivo = async (func) => {
    const vaiInativar = func.ativo !== false;
    const pergunta = vaiInativar
      ? `Inativar "${func.nome}"?\n\n• Ele deixará de aparecer para novos lançamentos de horas.\n• O histórico de horas permanece salvo para fechamento e futura readmissão.`
      : `Reativar (readmitir) "${func.nome}" para voltar a lançar horas?`;

    if (!window.confirm(pergunta)) return;

    try {
      await axios.patch(`${API_URL_FUNCIONARIOS}/${func.id}/status`, {
        ativo: !vaiInativar,
      });
      onFuncionariosChange();
    } catch {
      alert("Erro ao alterar status do funcionário.");
    }
  };

  const handleDelete = async (func) => {
    const qtd = Number(func.total_registros || 0);
    const mensagem =
      qtd > 0
        ? `ATENÇÃO: "${func.nome}" possui ${qtd} ${
            qtd === 1 ? "registro de hora lançado" : "registros de horas lançados"
          }.\n\n• Ao EXCLUIR, o funcionário E todos os ${qtd} registros de horas dele serão apagados definitivamente do banco.\n• Se for um desligamento e você quiser manter o histórico (ou readmitir no futuro), cancele e clique em "Inativar".\n\nDeseja realmente EXCLUIR tudo definitivamente?`
        : `Excluir definitivamente o cadastro de "${func.nome}"?`;

    if (window.confirm(mensagem)) {
      try {
        await axios.delete(`${API_URL_FUNCIONARIOS}/${func.id}`);
        onFuncionariosChange();
      } catch {
        alert("Erro ao excluir.");
      }
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
      <h2 className="text-2xl font-semibold mb-5 text-gray-700">
        {editFuncId ? "Editar Funcionário" : "Novo Funcionário"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Nome
            </label>
            <input
              type="text"
              name="nome"
              value={formData.nome}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded"
              ref={nomeRef}
              onKeyDown={(e) => handleKeyDown(e, cpfRef)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              CPF
            </label>
            <input
              type="text"
              name="cpf"
              placeholder="000.000.000-00"
              value={formData.cpf}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded"
              ref={cpfRef}
              onKeyDown={(e) => handleKeyDown(e, funcaoRef)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Função
            </label>
            <input
              type="text"
              name="funcao"
              value={formData.funcao}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded"
              ref={funcaoRef}
              onKeyDown={(e) => handleKeyDown(e, salarioRef)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Salário
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              name="salario"
              placeholder="0.00"
              value={formData.salario}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded"
              ref={salarioRef}
              onKeyDown={(e) => handleKeyDown(e, insalubridadeRef)}
            />
          </div>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="insalubridade-check"
            name="insalubridade"
            checked={formData.insalubridade}
            onChange={handleChange}
            className="mr-2"
            ref={insalubridadeRef}
            onKeyDown={(e) => handleKeyDown(e, submitButtonRef)}
          />
          <label htmlFor="insalubridade-check">Insalubridade</label>
        </div>
        <div className="flex justify-end gap-4">
          {editFuncId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            ref={submitButtonRef}
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {editFuncId ? "Salvar" : "Adicionar"}
          </button>
        </div>
      </form>

      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex gap-1.5">
            {[
              ["todos", `Todos (${contagemStatus.todos})`],
              ["ativos", `Ativos (${contagemStatus.ativos})`],
              ["inativos", `Inativos (${contagemStatus.inativos})`],
            ].map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                onClick={() => setFiltroStatus(valor)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  filtroStatus === valor
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
                }`}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nome
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  CPF
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Função
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Salário
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Insal.
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {funcionariosExibidos.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="px-4 py-4 text-center text-sm text-gray-500"
                  >
                    Nenhum funcionário encontrado neste filtro.
                  </td>
                </tr>
              )}
              {funcionariosExibidos.map((f) => {
                const isAtivo = f.ativo !== false;
                return (
                  <tr
                    key={f.id}
                    className={`hover:bg-gray-50 ${
                      !isAtivo ? "bg-gray-50/60 text-gray-500" : ""
                    }`}
                  >
                    <td className="px-4 py-2 font-medium">
                      {f.nome}
                      {Number(f.total_registros) > 0 && (
                        <span className="ml-2 text-xs text-gray-400 font-normal">
                          ({f.total_registros}{" "}
                          {Number(f.total_registros) === 1 ? "reg." : "regs."})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {isAtivo ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                          Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-zinc-200 text-zinc-700">
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2">{f.cpf}</td>
                    <td className="px-4 py-2">{f.funcao}</td>
                    <td className="px-4 py-2">{formatarMoeda(f.salario)}</td>
                    <td className="px-4 py-2">
                      {f.insalubridade ? "Sim" : "Não"}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEdit(f)}
                        className="text-blue-600 hover:text-blue-800 mr-3"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleAtivo(f)}
                        className={`mr-3 font-medium ${
                          isAtivo
                            ? "text-amber-600 hover:text-amber-800"
                            : "text-emerald-600 hover:text-emerald-800"
                        }`}
                      >
                        {isAtivo ? "Inativar" : "Reativar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(f)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// --- Bloco de Cadastro de Gerentes ---
function CadastroGerentesView({
  gerentes,
  onGerentesChange,
  setGerentesLocal,
}) {
  const [nome, setNome] = useState("");
  const [editId, setEditId] = useState(null);
  const inputRef = useRef(null);

  const handleEdit = (gerente) => {
    setNome(gerente.nome || "");
    setEditId(gerente.id);
    if (inputRef.current) inputRef.current.focus();
  };

  const handleCancel = () => {
    setNome("");
    setEditId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      alert("Informe o nome do gerente.");
      return;
    }

    try {
      if (editId) {
        await axios.put(`${API_URL_GERENTES}/${editId}`, { nome: nomeLimpo });
      } else {
        await axios.post(API_URL_GERENTES, { nome: nomeLimpo });
      }
      await onGerentesChange();
      setNome("");
      setEditId(null);
    } catch (error) {
      if (error.response?.status === 409 || error.response?.status === 400) {
        alert(error.response.data.message);
        return;
      }
      // Fallback local
      if (editId) {
        setGerentesLocal((prev) =>
          prev.map((g) => (g.id === editId ? { ...g, nome: nomeLimpo } : g))
        );
      } else {
        setGerentesLocal((prev) => [
          ...prev,
          { id: Date.now(), nome: nomeLimpo },
        ]);
      }
      setNome("");
      setEditId(null);
    }
  };

  const handleDelete = async (gerente) => {
    if (!window.confirm(`Remover o gerente "${gerente.nome}"?`)) return;
    try {
      await axios.delete(`${API_URL_GERENTES}/${gerente.id}`);
      await onGerentesChange();
    } catch {
      setGerentesLocal((prev) => prev.filter((g) => g.id !== gerente.id));
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
      <h2 className="text-2xl font-semibold mb-5 text-gray-700">
        {editId ? "Editar Gerente" : "Gerentes"}
      </h2>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end mb-6"
      >
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-600 mb-1">
            Nome do Gerente
          </label>
          <input
            type="text"
            ref={inputRef}
            placeholder="Ex: Marcos, Osvaldo..."
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded"
          />
        </div>
        <div className="flex gap-2">
          {editId && (
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {editId ? "Salvar" : "Adicionar"}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Nome
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {gerentes.length === 0 && (
              <tr>
                <td colSpan="2" className="px-4 py-4 text-center text-gray-500">
                  Nenhum gerente cadastrado.
                </td>
              </tr>
            )}
            {gerentes.map((g) => (
              <tr key={g.id || g.nome} className="hover:bg-gray-50">
                <td className="px-4 py-2 text-gray-900">{g.nome}</td>
                <td className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(g)}
                    className="text-blue-600 hover:text-blue-800 mr-3"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(g)}
                    className="text-red-600 hover:text-red-800"
                  >
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Bloco de Cadastro de Feriados do Ano ---
function CadastroFeriadosView({
  feriados,
  feriadosSet,
  onFeriadosChange,
  setFeriadosLocal,
}) {
  const anoAtual = String(new Date().getFullYear());
  const [dataFeriado, setDataFeriado] = useState("");
  const [descricao, setDescricao] = useState("");
  const [anoFiltro, setAnoFiltro] = useState(anoAtual);
  const [gerandoAno, setGerandoAno] = useState(false);

  const anosDisponiveis = useMemo(() => {
    const anos = new Set([anoAtual]);
    feriados.forEach((f) => {
      const iso = normalizarDataISO(f.data);
      if (iso && iso.length >= 4) anos.add(iso.slice(0, 4));
    });
    return Array.from(anos).sort();
  }, [feriados, anoAtual]);

  const proximoAnoSugerido = useMemo(() => {
    const anosComFeriados = feriados
      .map((f) => Number(normalizarDataISO(f.data).slice(0, 4)))
      .filter((n) => Number.isInteger(n) && n >= 2000);
    const maiorAno =
      anosComFeriados.length > 0
        ? Math.max(...anosComFeriados)
        : Number(anoAtual);
    return String(maiorAno + 1);
  }, [feriados, anoAtual]);

  const [anoParaGerar, setAnoParaGerar] = useState("");
  const anoDestinoEfetivo = anoParaGerar || proximoAnoSugerido;

  const feriadosFiltrados = useMemo(() => {
    const lista = [...feriados].sort((a, b) =>
      normalizarDataISO(a.data).localeCompare(normalizarDataISO(b.data))
    );
    if (anoFiltro === "todos") return lista;
    return lista.filter((f) => normalizarDataISO(f.data).startsWith(anoFiltro));
  }, [feriados, anoFiltro]);

  const handleGerarAno = async () => {
    const anoNum = Number(anoDestinoEfetivo);
    if (!Number.isInteger(anoNum) || anoNum < 2000 || anoNum > 2100) {
      alert("Informe um ano válido entre 2000 e 2100.");
      return;
    }

    setGerandoAno(true);
    try {
      const res = await axios.post(`${API_URL_FERIADOS}/gerar-ano`, {
        ano: anoNum,
      });
      await onFeriadosChange();
      setAnoFiltro(String(anoNum));
      setAnoParaGerar("");
      if (res.data?.inseridos === 0) {
        alert(`Os feriados de ${anoNum} já estão todos cadastrados.`);
      }
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        "Não foi possível gerar os feriados do ano.";
      alert(msg);
    } finally {
      setGerandoAno(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dataFeriado) {
      alert("Informe a data do feriado.");
      return;
    }

    const dataLimpa = normalizarDataISO(dataFeriado);
    const jaExiste = feriados.some(
      (f) => normalizarDataISO(f.data) === dataLimpa
    );
    if (jaExiste) {
      alert("Esta data já está cadastrada na lista de feriados.");
      return;
    }

    try {
      await axios.post(API_URL_FERIADOS, {
        data: dataLimpa,
        descricao: descricao.trim(),
      });
      await onFeriadosChange();
      setAnoFiltro(dataLimpa.slice(0, 4));
      setDataFeriado("");
      setDescricao("");
    } catch (error) {
      if (error.response?.status === 409 || error.response?.status === 400) {
        alert(error.response.data.message);
        return;
      }
      // Fallback local caso o backend antigo ainda não tenha sido reiniciado
      setFeriadosLocal((prev) => [
        ...prev,
        { id: Date.now(), data: dataLimpa, descricao: descricao.trim() },
      ]);
      setAnoFiltro(dataLimpa.slice(0, 4));
      setDataFeriado("");
      setDescricao("");
    }
  };

  const handleDelete = async (feriado) => {
    if (!window.confirm(`Remover o feriado de ${formatarDataBR(feriado.data)}?`)) {
      return;
    }
    try {
      if (feriado.id) {
        await axios.delete(`${API_URL_FERIADOS}/${feriado.id}`);
        await onFeriadosChange();
      } else {
        setFeriadosLocal((prev) =>
          prev.filter((f) => normalizarDataISO(f.data) !== normalizarDataISO(feriado.data))
        );
      }
    } catch {
      setFeriadosLocal((prev) =>
        prev.filter((f) => normalizarDataISO(f.data) !== normalizarDataISO(feriado.data))
      );
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-5 gap-4">
        <h2 className="text-2xl font-semibold text-gray-700">
          Feriados do Ano
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="2000"
              max="2100"
              value={anoDestinoEfetivo}
              onChange={(e) => setAnoParaGerar(e.target.value)}
              className="w-24 p-2 border border-gray-300 rounded text-sm"
              title="Ano para gerar os feriados automaticamente"
            />
            <button
              type="button"
              onClick={handleGerarAno}
              disabled={gerandoAno}
              className="px-4 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700 disabled:opacity-50 whitespace-nowrap"
            >
              {gerandoAno
                ? "Gerando..."
                : `Gerar Ano ${anoDestinoEfetivo || ""}`}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-600">
              Filtrar Ano:
            </label>
            <select
              value={anoFiltro}
              onChange={(e) => setAnoFiltro(e.target.value)}
              className="p-2 border border-gray-300 rounded bg-white text-sm"
            >
              <option value="todos">Todos os anos</option>
              {anosDisponiveis.map((ano) => (
                <option key={ano} value={ano}>
                  {ano}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mb-6"
      >
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">
            Data do Feriado
          </label>
          <SingleDatePickerPopover
            value={dataFeriado}
            onChange={setDataFeriado}
            holidays={feriadosSet}
            placeholder="Selecionar data do feriado..."
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">
            Descrição (opcional)
          </label>
          <input
            type="text"
            placeholder="Ex: Aniversário da Cidade, Carnaval..."
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded"
          />
        </div>
        <div>
          <button
            type="submit"
            className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Adicionar Feriado
          </button>
        </div>
      </form>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Data
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Dia da Semana
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Descrição
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {feriadosFiltrados.length === 0 && (
              <tr>
                <td colSpan="4" className="px-4 py-4 text-center text-gray-500">
                  Nenhum feriado cadastrado para este período.
                </td>
              </tr>
            )}
            {feriadosFiltrados.map((f) => {
              const diaIdx = getDiaSemanaUTC(f.data);
              return (
                <tr key={f.id || f.data} className="hover:bg-gray-50">
                  <td className="px-4 py-2 font-medium text-gray-900">
                    {formatarDataBR(f.data)}
                  </td>
                  <td className="px-4 py-2 text-gray-600">
                    {diaIdx >= 0 ? DIAS_SEMANA_NOMES[diaIdx] : "--"}
                  </td>
                  <td className="px-4 py-2 text-gray-600">
                    {f.descricao || "--"}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(f)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Componente de Resumo (com Detalhamento Dia a Dia ao clicar no Funcionário) ---
function ResumoTabela({ registros, funcionarios, feriadosSet, onEditRegistro }) {
  const calcularDatasPadrao = () => {
    const hoje = new Date();
    const dataFimPadrao = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 27);
    const dataInicioPadrao = new Date(
      hoje.getFullYear(),
      hoje.getMonth() - 2,
      28
    );
    return {
      inicio: formatarDataParaInput(dataInicioPadrao),
      fim: formatarDataParaInput(dataFimPadrao),
    };
  };
  const datasPadrao = calcularDatasPadrao();
  const [dataInicio, setDataInicio] = useState(datasPadrao.inicio);
  const [dataFim, setDataFim] = useState(datasPadrao.fim);
  const [funcionarioExpandidoId, setFuncionarioExpandidoId] = useState(null);

  const formatTimeCurto = (t) => (!t ? "--" : String(t).substring(0, 5));

  const dadosResumo = useMemo(() => {
    const funcStatsById = new Map();
    const funcIdByNome = new Map();

    funcionarios.forEach((f) => {
      const entry = {
        id: Number(f.id),
        nome: f.nome,
        cpf: f.cpf,
        salario: Number(f.salario || 0),
        insalubridade: Boolean(f.insalubridade),
        ativo: f.ativo !== false,
        normais: 0,
        he50: 0,
        he100: 0,
        hn100: 0,
        detalhes: [],
      };
      funcStatsById.set(Number(f.id), entry);
      funcIdByNome.set(String(f.nome || "").trim().toLowerCase(), Number(f.id));
    });

    const LIMITE_DIARIO_MINUTOS = 504; // 8h24
    const LIMITE_HN_MINUTOS = 420; // 7h00

    const registrosFiltrados = registros.filter((reg) => {
      if (!dataInicio && !dataFim) return true;
      const dataRegStr = normalizarDataISO(reg.data);
      if (!dataRegStr) return false;
      if (dataInicio && dataRegStr < dataInicio) return false;
      if (dataFim && dataRegStr > dataFim) return false;
      return true;
    });

    registrosFiltrados.forEach((reg) => {
      const {
        funcionario_id,
        funcionario,
        gerente,
        data,
        entrada,
        saida,
        entrada_almoco,
        saida_almoco,
      } = reg;

      if (!data) return;

      // Vincula prioritariamente pelo ID do funcionário, com fallback seguro pelo nome
      let targetId =
        funcionario_id && funcStatsById.has(Number(funcionario_id))
          ? Number(funcionario_id)
          : null;
      if (!targetId && funcionario) {
        targetId =
          funcIdByNome.get(String(funcionario).trim().toLowerCase()) || null;
      }
      if (!targetId || !funcStatsById.has(targetId)) return;

      const stats = funcStatsById.get(targetId);
      const dataString = normalizarDataISO(data);
      const diaDaSemana = getDiaSemanaUTC(dataString);
      const isFeriado = feriadosSet.has(dataString);
      const nomeDiaSemana =
        diaDaSemana >= 0 ? DIAS_SEMANA_NOMES[diaDaSemana] : "--";
      const tipoDia = isFeriado
        ? "Feriado"
        : diaDaSemana === 0 || diaDaSemana === 6
        ? "Fim de Semana"
        : "Dia Útil";

      const analise = analisarTurno({
        entrada,
        saida,
        entrada_almoco,
        saida_almoco,
      });

      // Se faltar entrada/saída ou tiver horário inconsistente, registra no detalhamento sem distorcer a soma
      if (analise.status !== "ok") {
        stats.detalhes.push({
          id: reg.id,
          data: dataString,
          diaSemana: nomeDiaSemana,
          tipoDia,
          gerente: gerente || "--",
          entrada,
          entrada_almoco,
          saida_almoco,
          saida,
          normais: 0,
          he50: 0,
          he100: 0,
          hn100: 0,
          incompleto: true,
          erroHorario:
            analise.status === "invalido" ? analise.erro : undefined,
          registroOriginal: reg,
        });
        return;
      }

      const {
        minutosNoturnosDoDia,
        minutosDiurnosDoDia,
      } = analise;

      const noturnasParaSoma = Math.min(
        minutosNoturnosDoDia,
        LIMITE_HN_MINUTOS
      );

      let diaNormais = 0;
      let diaHe50 = 0;
      let diaHe100 = 0;
      let diaHn100 = 0;

      if (diaDaSemana === 0 || diaDaSemana === 6 || isFeriado) {
        if (minutosDiurnosDoDia > 0) diaHe100 += minutosDiurnosDoDia;
        if (noturnasParaSoma > 0) diaHn100 += noturnasParaSoma;
      } else {
        if (noturnasParaSoma > 0) diaHn100 += noturnasParaSoma;

        if (minutosDiurnosDoDia > LIMITE_DIARIO_MINUTOS) {
          diaNormais += LIMITE_DIARIO_MINUTOS;
          const extraDiurno = minutosDiurnosDoDia - LIMITE_DIARIO_MINUTOS;
          if (extraDiurno <= 120) {
            diaHe50 += extraDiurno;
          } else {
            diaHe50 += 120;
            diaHe100 += extraDiurno - 120;
          }
        } else if (minutosDiurnosDoDia > 0) {
          diaNormais += minutosDiurnosDoDia;
        }
      }

      stats.normais += diaNormais;
      stats.he50 += diaHe50;
      stats.he100 += diaHe100;
      stats.hn100 += diaHn100;

      stats.detalhes.push({
        id: reg.id,
        data: dataString,
        diaSemana: nomeDiaSemana,
        tipoDia,
        gerente: gerente || "--",
        entrada,
        entrada_almoco,
        saida_almoco,
        saida,
        normais: diaNormais,
        he50: diaHe50,
        he100: diaHe100,
        hn100: diaHn100,
        incompleto: false,
        registroOriginal: reg,
      });
    });

    // Ordena os dias de cada funcionário em ordem cronológica para conferência
    funcStatsById.forEach((entry) => {
      entry.detalhes.sort((a, b) => a.data.localeCompare(b.data));
    });

    // Funcionários ativos aparecem sempre; inativos aparecem apenas se tiveram horas no período selecionado
    return Array.from(funcStatsById.values()).filter(
      (entry) => entry.ativo || entry.detalhes.length > 0
    );
  }, [registros, funcionarios, dataInicio, dataFim, feriadosSet]);

  const handleExport = () => {
    const dataParaExportar = dadosResumo.map((item) => ({
      Funcionário: item.nome,
      CPF: item.cpf,
      Salário: Number(item.salario || 0),
      Insalubridade: item.insalubridade ? "Sim" : "Não",
      "Horas Normais": formatarMinutos(item.normais),
      "HE 50%": formatarMinutos(item.he50),
      "HE 100%": formatarMinutos(item.he100),
      "HN 100%": formatarMinutos(item.hn100),
      "Total Horas": formatarMinutos(
        item.normais + item.he50 + item.he100 + item.hn100
      ),
    }));
    const ws = XLSX.utils.json_to_sheet(dataParaExportar);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Resumo de Horas");
    const sufixoPeriodo = montarSufixoPeriodoArquivo(
      dataInicio,
      dataFim,
      registros.map((r) => r.data)
    );
    XLSX.writeFile(wb, `ResumoHoras${sufixoPeriodo}.xlsx`);
  };

  const handleExportDetalheFuncionario = (e, item) => {
    e.stopPropagation();
    const linhas = item.detalhes.map((d) => ({
      Data: formatarDataBR(d.data),
      "Dia da Semana": d.diaSemana,
      Tipo: d.incompleto ? "Incompleto" : d.tipoDia,
      Entrada: formatTimeCurto(d.entrada),
      "Almoço (Início)": formatTimeCurto(d.entrada_almoco),
      "Almoço (Fim)": formatTimeCurto(d.saida_almoco),
      Saída: formatTimeCurto(d.saida),
      Gerente: d.gerente,
      "Horas Normais": formatarMinutos(d.normais),
      "HE 50%": formatarMinutos(d.he50),
      "HE 100%": formatarMinutos(d.he100),
      "HN 100%": formatarMinutos(d.hn100),
      "Total Dia": formatarMinutos(d.normais + d.he50 + d.he100 + d.hn100),
    }));
    linhas.push({
      Data: "TOTAL",
      "Dia da Semana": "",
      Tipo: "",
      Entrada: "",
      "Almoço (Início)": "",
      "Almoço (Fim)": "",
      Saída: "",
      Gerente: "",
      "Horas Normais": formatarMinutos(item.normais),
      "HE 50%": formatarMinutos(item.he50),
      "HE 100%": formatarMinutos(item.he100),
      "HN 100%": formatarMinutos(item.hn100),
      "Total Dia": formatarMinutos(
        item.normais + item.he50 + item.he100 + item.hn100
      ),
    });

    const ws = XLSX.utils.json_to_sheet(linhas);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Espelho Dia a Dia");
    const sufixoPeriodo = montarSufixoPeriodoArquivo(
      dataInicio,
      dataFim,
      item.detalhes.map((d) => d.data)
    );
    const nomeLimpo = item.nome.trim().replace(/\s+/g, "_");
    const nomeArquivo = `Espelho_${nomeLimpo}${sufixoPeriodo}.xlsx`;
    XLSX.writeFile(wb, nomeArquivo);
  };

  const toggleExpandir = (id) => {
    setFuncionarioExpandidoId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-2xl font-semibold text-gray-700">Resumo</h2>
        <button
          onClick={handleExport}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          Exportar Excel
        </button>
      </div>
      <div className="flex flex-wrap justify-between gap-4 mb-6 items-end">
        <div className="w-full sm:w-80">
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Período de Apuração
          </label>
          <DateRangePickerPopover
            startDate={dataInicio}
            endDate={dataFim}
            onChangeRange={(inicio, fim) => {
              setDataInicio(inicio);
              setDataFim(fim);
            }}
            presets={PRESETS_RESUMO}
            holidays={feriadosSet}
            placeholder="Selecionar período de apuração..."
            allowClear
          />
        </div>
        <span className="text-xs text-gray-500">
          Clique em um funcionário na tabela para conferir o cálculo dia a dia.
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {[
                "Funcionário",
                "CPF",
                "Salário",
                "Insal.",
                "Horas Normais",
                "HE 50%",
                "HE 100%",
                "HN 100%",
                "Total Horas",
              ].map((col) => (
                <th
                  key={col}
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {dadosResumo.map((item) => {
              const aberto = funcionarioExpandidoId === item.id;
              return (
                <React.Fragment key={item.id || item.nome}>
                  <tr
                    onClick={() => toggleExpandir(item.id)}
                    title="Clique para abrir o detalhamento dia a dia"
                    className={`cursor-pointer transition-colors ${
                      aberto
                        ? "bg-blue-50 hover:bg-blue-100"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    <td className="px-4 py-2 font-medium text-gray-900">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-blue-600 w-3">
                          {aberto ? "▼" : "▶"}
                        </span>
                        <span>{item.nome}</span>
                        {!item.ativo && (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-700 text-[11px] font-medium">
                            Inativo
                          </span>
                        )}
                        <span className="text-xs text-gray-400 font-normal">
                          ({item.detalhes.length})
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2">{item.cpf || "--"}</td>
                    <td className="px-4 py-2">{formatarMoeda(item.salario)}</td>
                    <td className="px-4 py-2">
                      {item.insalubridade ? "Sim" : "Não"}
                    </td>
                    <td className="px-4 py-2">
                      {formatarMinutos(item.normais)}
                    </td>
                    <td className="px-4 py-2">{formatarMinutos(item.he50)}</td>
                    <td className="px-4 py-2">{formatarMinutos(item.he100)}</td>
                    <td className="px-4 py-2">{formatarMinutos(item.hn100)}</td>
                    <td className="px-4 py-2 font-bold">
                      {formatarMinutos(
                        item.normais + item.he50 + item.he100 + item.hn100
                      )}
                    </td>
                  </tr>

                  {aberto && (
                    <tr className="bg-gray-50">
                      <td colSpan="9" className="px-4 py-4">
                        <div className="bg-white border border-blue-200 rounded-lg p-4 shadow-sm">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3">
                            <h3 className="text-sm font-semibold text-gray-700">
                              Memória de Cálculo Dia a Dia — {item.nome} (
                              {item.detalhes.length}{" "}
                              {item.detalhes.length === 1
                                ? "registro"
                                : "registros"}
                              )
                            </h3>
                            {item.detalhes.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) =>
                                  handleExportDetalheFuncionario(e, item)
                                }
                                className="px-3 py-1.5 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                              >
                                Exportar Espelho Individual (Excel)
                              </button>
                            )}
                          </div>

                          {item.detalhes.length === 0 ? (
                            <p className="text-sm text-gray-500 py-2">
                              Nenhum registro encontrado para este funcionário no
                              período selecionado.
                            </p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="min-w-full text-xs divide-y divide-gray-200">
                                <thead className="bg-gray-100">
                                  <tr>
                                    {[
                                      "Data",
                                      "Dia / Tipo",
                                      "Entrada",
                                      "Almoço",
                                      "Saída",
                                      "Gerente",
                                      "Normais",
                                      "HE 50%",
                                      "HE 100%",
                                      "HN 100%",
                                      "Total Dia",
                                      "Ação",
                                    ].map((h) => (
                                      <th
                                        key={h}
                                        className="px-3 py-2 text-left font-medium text-gray-600 uppercase"
                                      >
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {item.detalhes.map((det) => {
                                    const isEspecial =
                                      det.tipoDia !== "Dia Útil";
                                    const almocoTexto =
                                      det.entrada_almoco && det.saida_almoco
                                        ? `${formatTimeCurto(
                                            det.entrada_almoco
                                          )} - ${formatTimeCurto(
                                            det.saida_almoco
                                          )}`
                                        : "--";
                                    return (
                                      <tr
                                        key={det.id}
                                        className={
                                          det.incompleto
                                            ? "bg-amber-50"
                                            : isEspecial
                                            ? "bg-red-50/40"
                                            : "hover:bg-gray-50"
                                        }
                                      >
                                        <td className="px-3 py-2 font-medium text-gray-800 whitespace-nowrap">
                                          {formatarDataBR(det.data)}
                                        </td>
                                        <td className="px-3 py-2 whitespace-nowrap">
                                          <span className="text-gray-600 mr-1.5">
                                            {det.diaSemana}
                                          </span>
                                          {det.incompleto ? (
                                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">
                                              Incompleto
                                            </span>
                                          ) : isEspecial ? (
                                            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-medium">
                                              {det.tipoDia}
                                            </span>
                                          ) : null}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700">
                                          {formatTimeCurto(det.entrada)}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700 whitespace-nowrap">
                                          {almocoTexto}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700">
                                          {formatTimeCurto(det.saida)}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700">
                                          {det.gerente}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700">
                                          {formatarMinutos(det.normais)}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700">
                                          {det.he50 > 0 ? (
                                            <span className="font-semibold text-blue-700">
                                              {formatarMinutos(det.he50)}
                                            </span>
                                          ) : (
                                            "00:00"
                                          )}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700">
                                          {det.he100 > 0 ? (
                                            <span className="font-semibold text-red-700">
                                              {formatarMinutos(det.he100)}
                                            </span>
                                          ) : (
                                            "00:00"
                                          )}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700">
                                          {det.hn100 > 0 ? (
                                            <span className="font-semibold text-purple-700">
                                              {formatarMinutos(det.hn100)}
                                            </span>
                                          ) : (
                                            "00:00"
                                          )}
                                        </td>
                                        <td className="px-3 py-2 font-semibold text-gray-900">
                                          {formatarMinutos(
                                            det.normais +
                                              det.he50 +
                                              det.he100 +
                                              det.hn100
                                          )}
                                        </td>
                                        <td className="px-3 py-2">
                                          {onEditRegistro && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                onEditRegistro(
                                                  det.registroOriginal
                                                );
                                              }}
                                              className="text-blue-600 hover:text-blue-800 font-medium"
                                            >
                                              Editar
                                            </button>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                                <tfoot className="bg-gray-100 font-semibold text-gray-800">
                                  <tr>
                                    <td colSpan="6" className="px-3 py-2">
                                      Total no Período
                                    </td>
                                    <td className="px-3 py-2">
                                      {formatarMinutos(item.normais)}
                                    </td>
                                    <td className="px-3 py-2">
                                      {formatarMinutos(item.he50)}
                                    </td>
                                    <td className="px-3 py-2">
                                      {formatarMinutos(item.he100)}
                                    </td>
                                    <td className="px-3 py-2">
                                      {formatarMinutos(item.hn100)}
                                    </td>
                                    <td className="px-3 py-2">
                                      {formatarMinutos(
                                        item.normais +
                                          item.he50 +
                                          item.he100 +
                                          item.hn100
                                      )}
                                    </td>
                                    <td className="px-3 py-2"></td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Componente Principal ---
export default function App() {
  const [view, setView] = useState("registros");
  const [registros, setRegistros] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [feriados, setFeriados] = useState(() => {
    try {
      const salvo = localStorage.getItem("feriados_cadastrados");
      if (salvo) {
        const parsed = JSON.parse(salvo);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignora erro de parse
    }
    return FERIADOS_INICIAIS;
  });
  const [gerentesLista, setGerentesLista] = useState(() => {
    try {
      const salvo = localStorage.getItem("gerentes_cadastrados");
      if (salvo) {
        const parsed = JSON.parse(salvo);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignora erro de parse
    }
    return GERENTES_INICIAIS;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [registroEmEdicao, setRegistroEmEdicao] = useState(null);
  const registroEmEdicaoRef = useRef(null);

  const gerentes = useMemo(
    () => gerentesLista.map((g) => g.nome).filter(Boolean),
    [gerentesLista]
  );

  useEffect(() => {
    registroEmEdicaoRef.current = registroEmEdicao;
  }, [registroEmEdicao]);

  useEffect(() => {
    try {
      localStorage.setItem("feriados_cadastrados", JSON.stringify(feriados));
    } catch {
      // ignora erro de storage
    }
  }, [feriados]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "gerentes_cadastrados",
        JSON.stringify(gerentesLista)
      );
    } catch {
      // ignora erro de storage
    }
  }, [gerentesLista]);

  const feriadosSet = useMemo(() => {
    return new Set(feriados.map((f) => normalizarDataISO(f.data)).filter(Boolean));
  }, [feriados]);

  const fetchFeriados = useCallback(async () => {
    try {
      const res = await axios.get(API_URL_FERIADOS);
      if (Array.isArray(res.data)) {
        setFeriados(res.data);
      }
    } catch {
      // mantém vetor local se indisponível
    }
  }, []);

  const fetchGerentes = useCallback(async () => {
    try {
      const res = await axios.get(API_URL_GERENTES);
      if (Array.isArray(res.data)) {
        setGerentesLista(res.data);
      }
    } catch {
      // mantém lista local se indisponível
    }
  }, []);

  const fetchRegistros = useCallback(async () => {
    try {
      const res = await axios.get(API_URL_HORAS);
      setRegistros(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchFuncionarios = useCallback(async () => {
    try {
      const res = await axios.get(API_URL_FUNCIONARIOS);
      setFuncionarios(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [resHoras, resFunc] = await Promise.all([
        axios.get(API_URL_HORAS),
        axios.get(API_URL_FUNCIONARIOS),
      ]);
      const horas = Array.isArray(resHoras.data) ? resHoras.data : [];
      const funcs = Array.isArray(resFunc.data) ? resFunc.data : [];
      setRegistros(horas);
      setFuncionarios(funcs);
      fetchFeriados();
      fetchGerentes();
      if (!Array.isArray(resHoras.data) || !Array.isArray(resFunc.data)) {
        setError("Resposta inválida do servidor.");
      } else {
        setError(null);
      }
    } catch (err) {
      console.error("Erro inicial:", err);
      setError("Falha ao carregar dados.");
    } finally {
      setLoading(false);
    }
  }, [fetchFeriados, fetchGerentes]);

  // Socket único sem reconectar a cada clique em Editar
  useEffect(() => {
    fetchData();
    const socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
    });
    socket.on("connect", () => console.log("Conectado ao Socket.IO"));
    socket.on("atualizacao_tabela_horas", () => {
      if (!registroEmEdicaoRef.current) {
        fetchRegistros();
      }
    });
    socket.on("atualizacao_funcionarios", () => {
      fetchFuncionarios();
    });
    socket.on("atualizacao_feriados", () => {
      fetchFeriados();
    });
    socket.on("atualizacao_gerentes", () => {
      fetchGerentes();
    });
    return () => socket.disconnect();
  }, [fetchData, fetchRegistros, fetchFuncionarios, fetchFeriados, fetchGerentes]);

  const handleDeleteRegistro = async (id) => {
    if (window.confirm("Excluir?")) {
      try {
        await axios.delete(`${API_URL_HORAS}/${id}`);
      } catch {
        alert("Erro ao excluir registro.");
      }
    }
  };

  const handleEditRegistro = (reg) => {
    setRegistroEmEdicao(reg);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setView("registros");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-8">
          Sistema de Controle de Horas
        </h1>
        <NavTabs view={view} setView={setView} />
        {loading && <p>Carregando...</p>}
        {error && <p className="text-red-500">{error}</p>}
        <div className={view !== "registros" ? "hidden" : ""}>
          <Form
            key={registroEmEdicao ? `edit-${registroEmEdicao.id}` : "novo"}
            onRegistroAdicionado={fetchRegistros}
            registroEmEdicao={registroEmEdicao}
            setRegistroEmEdicao={setRegistroEmEdicao}
            registros={registros}
            funcionarios={funcionarios}
            gerentes={gerentes}
            feriadosSet={feriadosSet}
          />
          {!loading && !error && (
            <Tabela
              registros={registros}
              onEdit={handleEditRegistro}
              onDelete={handleDeleteRegistro}
              feriadosSet={feriadosSet}
            />
          )}
        </div>
        <div className={view !== "resumo" ? "hidden" : ""}>
          {!loading && (
            <ResumoTabela
              registros={registros}
              funcionarios={funcionarios}
              feriadosSet={feriadosSet}
              onEditRegistro={handleEditRegistro}
            />
          )}
        </div>
        <div className={view !== "cadastro" ? "hidden" : ""}>
          {!loading && (
            <>
              <CadastroFuncionariosView
                funcionarios={funcionarios}
                onFuncionariosChange={() => {
                  fetchFuncionarios();
                  fetchRegistros();
                }}
              />
              <CadastroGerentesView
                gerentes={gerentesLista}
                onGerentesChange={() => {
                  fetchGerentes();
                  fetchRegistros();
                }}
                setGerentesLocal={setGerentesLista}
              />
              <CadastroFeriadosView
                feriados={feriados}
                feriadosSet={feriadosSet}
                onFeriadosChange={fetchFeriados}
                setFeriadosLocal={setFeriados}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
