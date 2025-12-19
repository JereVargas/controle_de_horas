import React, { useState, useEffect, useRef, useMemo } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import { io } from "socket.io-client";

// [CONFIGURAÇÃO]
const API_BASE_URL = "/api";
const API_URL_HORAS = `${API_BASE_URL}/horas`;
const API_URL_FUNCIONARIOS = `${API_BASE_URL}/funcionarios`;

// Socket.io (Automático)
const SOCKET_URL = `http://${window.location.hostname}:5000`;

// --- Lista Global de Feriados ---
const FERIADOS = new Set([
  "2025-01-01",
  "2025-04-18",
  "2025-04-21",
  "2025-05-01",
  "2025-06-19",
  "2025-09-07",
  "2025-10-11",
  "2025-10-12",
  "2025-11-02",
  "2025-11-15",
  "2025-11-20",
  "2025-12-08",
  "2025-12-20",
  "2025-12-25",
]);

// --- Helpers de Tempo ---
const parseTime = (timeStr) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
};
const formatarMinutos = (totalMinutos) => {
  const t = Math.round(totalMinutos);
  const h = Math.floor(t / 60);
  const m = t % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};
const getMinutosNoturnos = (inicioStr, fimStr) => {
  let inicioMin = parseTime(inicioStr);
  let fimMin = parseTime(fimStr);
  if (fimMin < inicioMin) fimMin += 1440;
  const periodosNoturnos = [
    { inicio: 0, fim: 300 },
    { inicio: 1320, fim: 1440 },
    { inicio: 1440, fim: 1740 },
  ];
  let minutosNoturnos = 0;
  for (const periodo of periodosNoturnos) {
    const inicioOverlap = Math.max(inicioMin, periodo.inicio);
    const fimOverlap = Math.min(fimMin, periodo.fim);
    if (inicioOverlap < fimOverlap)
      minutosNoturnos += fimOverlap - inicioOverlap;
  }
  return minutosNoturnos;
};
const formatarDataParaInput = (date) => {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, "0");
  const dia = String(date.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
};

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

// --- Componente do Formulário (Lançamento - COM AS NOVAS REGRAS) ---
function Form({
  onRegistroAdicionado,
  registroEmEdicao,
  setRegistroEmEdicao,
  registros,
  funcionarios,
  gerentes,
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
  const [formData, setFormData] = useState(initialState);
  const isEditing = Boolean(registroEmEdicao);

  // Refs
  const gerenteRef = useRef(null);
  const funcionarioRef = useRef(null);
  const dataRef = useRef(null);
  const entradaRef = useRef(null);
  const entradaAlmocoRef = useRef(null);
  const saidaAlmocoRef = useRef(null);
  const saidaRef = useRef(null);
  const submitButtonRef = useRef(null);

  useEffect(() => {
    if (isEditing) {
      setFormData({
        gerente: registroEmEdicao.gerente,
        funcionario: registroEmEdicao.funcionario,
        data: registroEmEdicao.data
          ? new Date(registroEmEdicao.data).toISOString().split("T")[0]
          : "",
        entrada: registroEmEdicao.entrada || "",
        saida: registroEmEdicao.saida || "",
        entrada_almoco: registroEmEdicao.entrada_almoco || "",
        saida_almoco: registroEmEdicao.saida_almoco || "",
      });
    } else {
      if (!formData.gerente) setFormData(initialState);
    }
  }, [registroEmEdicao]);

  // Regra Visual: Data Vermelha no FDS/Feriado
  const isDateWarning = useMemo(() => {
    if (!formData.data) return false;
    const dateObj = new Date(formData.data);
    const day = dateObj.getUTCDay();
    const dateStr = formData.data;
    return day === 0 || day === 6 || FERIADOS.has(dateStr);
  }, [formData.data]);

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
    setRegistroEmEdicao(null);
    if (gerenteRef.current) gerenteRef.current.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.gerente || !formData.funcionario || !formData.data) {
      alert("Gerente, Funcionário e Data são obrigatórios.");
      return;
    }

    // Regra: Validação de Nome Rigorosa
    const gerenteValido = gerentes.includes(formData.gerente);
    const funcionarioValido = funcionarios.some(
      (f) => f.nome === formData.funcionario
    );

    if (!gerenteValido) {
      alert(
        `O gerente "${formData.gerente}" não é válido. Selecione da lista.`
      );
      if (gerenteRef.current) gerenteRef.current.focus();
      return;
    }
    if (!funcionarioValido) {
      alert(
        `O funcionário "${formData.funcionario}" não existe. Selecione da lista.`
      );
      if (funcionarioRef.current) funcionarioRef.current.focus();
      return;
    }

    const registroFinal = {
      ...formData,
      entrada: formData.entrada || null,
      saida: formData.saida || null,
      entrada_almoco: formData.entrada_almoco || null,
      saida_almoco: formData.saida_almoco || null,
    };

    try {
      if (isEditing) {
        await axios.put(
          `${API_URL_HORAS}/${registroEmEdicao.id}`,
          registroFinal
        );
        setRegistroEmEdicao(null);
        setFormData(initialState);
      } else {
        await axios.post(API_URL_HORAS, registroFinal);

        // Regra: Lançamento em Lote (D+1)
        const dataAtual = new Date(formData.data);
        dataAtual.setUTCDate(dataAtual.getUTCDate() + 1);
        const proximoDia = dataAtual.toISOString().split("T")[0];

        setFormData((prev) => ({ ...prev, data: proximoDia }));
        if (dataRef.current) dataRef.current.focus();
      }
      if (onRegistroAdicionado) onRegistroAdicionado();
    } catch (error) {
      console.error("Erro ao salvar:", error);
      alert("Falha ao salvar registro.");
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-2xl font-semibold text-gray-700">
          {isEditing ? "Editar Registro" : "Novo Registro de Horas"}
        </h2>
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
            <input
              type="text"
              id="gerente"
              name="gerente"
              value={formData.gerente}
              onChange={handleChange}
              list="gerentes-list"
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              autoComplete="off"
              ref={gerenteRef}
              onKeyDown={(e) => handleKeyDown(e, funcionarioRef)}
            />
            <datalist id="gerentes-list">
              {gerentes.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>
          <div>
            <label
              htmlFor="funcionario"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Funcionário
            </label>
            <input
              type="text"
              id="funcionario"
              name="funcionario"
              value={formData.funcionario}
              onChange={handleChange}
              list="funcionarios-list"
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              autoComplete="off"
              ref={funcionarioRef}
              onKeyDown={(e) => handleKeyDown(e, dataRef)}
            />
            <datalist id="funcionarios-list">
              {funcionarios.map((f) => (
                <option key={f.id} value={f.nome} />
              ))}
            </datalist>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <label
              htmlFor="data"
              className={`block text-sm font-medium mb-1 ${
                isDateWarning ? "text-red-600 font-bold" : "text-gray-600"
              }`}
            >
              Data {isDateWarning && "(Fim de Semana / Feriado)"}
            </label>
            <input
              type="date"
              id="data"
              name="data"
              value={formData.data}
              onChange={handleChange}
              className={`w-full p-2 border rounded-md focus:ring-2 focus:outline-none ${
                isDateWarning
                  ? "border-red-500 bg-red-50 text-red-700 focus:ring-red-500"
                  : "border-gray-300 focus:ring-blue-500"
              }`}
              ref={dataRef}
              onKeyDown={(e) => handleKeyDown(e, entradaRef)}
            />
          </div>
        </div>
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
        <div className="flex justify-end gap-4">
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
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            {isEditing ? "Salvar Alterações" : "Adicionar Registro"}
          </button>
        </div>
      </form>
    </div>
  );
}

// --- Componente da Tabela (Registros - COM FILTRO INTELIGENTE) ---
function Tabela({ registros, onEdit, onDelete }) {
  const [filtro, setFiltro] = useState("");

  const formatTime = (time) => (!time ? "--" : time.substring(0, 5));
  const formatDate = (date) =>
    !date
      ? "--"
      : new Date(date).toLocaleString("pt-BR", {
          timeZone: "UTC",
          dateStyle: "short",
        });

  // Lista única para o filtro
  const funcionariosComRegistros = useMemo(() => {
    return [...new Set(registros.map((r) => r.funcionario))].sort();
  }, [registros]);

  const registrosFiltrados = registros.filter((reg) => {
    if (!filtro) return true;
    return reg.funcionario.toLowerCase().includes(filtro.toLowerCase());
  });
  const registrosExibidos = registrosFiltrados.slice(0, 30);

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mt-8">
      <div className="flex flex-col md:flex-row justify-between items-center mb-5 gap-4">
        <h2 className="text-2xl font-semibold text-gray-700">
          Registros Recentes
        </h2>
        <div className="w-full md:w-1/3">
          {/* Regra: Filtro Híbrido (Selection + Texto) */}
          <input
            type="text"
            list="filtro-funcionarios-list"
            placeholder="Filtrar ou selecionar funcionário..."
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          <datalist id="filtro-funcionarios-list">
            {funcionariosComRegistros.map((nome) => (
              <option key={nome} value={nome} />
            ))}
          </datalist>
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
                  {formatDate(reg.data)}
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
      <div className="mt-4 text-xs text-gray-400 text-center">
        Mostrando {registrosExibidos.length} de {registrosFiltrados.length}{" "}
        registros encontrados.
      </div>
    </div>
  );
}

// --- Componente de Cadastro (VISUAL ORIGINAL + Importação removida) ---
function CadastroFuncionariosView({ funcionarios, onFuncionariosChange }) {
  const initialState = {
    nome: "",
    cpf: "",
    funcao: "",
    salario: 0,
    insalubridade: false,
  };
  const [formData, setFormData] = useState(initialState);
  const [editFuncId, setEditFuncId] = useState(null);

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
      if (nextRef.current) nextRef.current.focus();
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleEdit = (func) => {
    setFormData({
      nome: func.nome,
      cpf: func.cpf,
      funcao: func.funcao,
      salario: func.salario,
      insalubridade: func.insalubridade,
    });
    setEditFuncId(func.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editFuncId) {
        await axios.put(`${API_URL_FUNCIONARIOS}/${editFuncId}`, formData);
      } else {
        await axios.post(API_URL_FUNCIONARIOS, formData);
      }
      onFuncionariosChange();
      setFormData(initialState);
      setEditFuncId(null);
    } catch (error) {
      if (error.response && error.response.status === 409) {
        alert(error.response.data.message);
      } else {
        alert("Erro ao salvar funcionário.");
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Excluir funcionário?")) {
      try {
        await axios.delete(`${API_URL_FUNCIONARIOS}/${id}`);
        onFuncionariosChange();
      } catch (err) {
        alert("Erro ao excluir.");
      }
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
      <h2 className="text-2xl font-semibold mb-5 text-gray-700">
        {editFuncId ? "Editar Funcionário" : "Novo Funcionário"}
      </h2>

      {/* Botão de Importação REMOVIDO aqui */}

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
              name="salario"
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
            name="insalubridade"
            checked={formData.insalubridade}
            onChange={handleChange}
            className="mr-2"
            ref={insalubridadeRef}
            onKeyDown={(e) => handleKeyDown(e, submitButtonRef)}
          />
          <label>Insalubridade</label>
        </div>
        <div className="flex justify-end gap-4">
          <button
            type="submit"
            ref={submitButtonRef}
            className="px-6 py-2 bg-blue-600 text-white rounded"
          >
            {editFuncId ? "Salvar" : "Adicionar"}
          </button>
        </div>
      </form>

      {/* Tabela Restaurada com todas as colunas */}
      <div className="mt-8 overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left">Nome</th>
              <th className="px-4 py-3 text-left">CPF</th>
              <th className="px-4 py-3 text-left">Função</th>
              <th className="px-4 py-3 text-left">Salário</th>
              <th className="px-4 py-3 text-left">Insal.</th>
              <th className="px-4 py-3 text-left">Ações</th>
            </tr>
          </thead>
          <tbody>
            {funcionarios.map((f) => (
              <tr key={f.id}>
                <td className="px-4 py-2">{f.nome}</td>
                <td className="px-4 py-2">{f.cpf}</td>
                <td className="px-4 py-2">{f.funcao}</td>
                <td className="px-4 py-2">
                  {f.salario
                    ? f.salario.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })
                    : "R$ 0,00"}
                </td>
                <td className="px-4 py-2">{f.insalubridade ? "Sim" : "Não"}</td>
                <td className="px-4 py-2">
                  <button
                    onClick={() => handleEdit(f)}
                    className="text-blue-600 mr-2"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleDelete(f.id)}
                    className="text-red-600"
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

// --- Componente de Resumo (VISUAL ORIGINAL: Com todas as colunas da planilha) ---
function ResumoTabela({ registros, funcionarios }) {
  const calcularDatasPadrao = () => {
    const hoje = new Date();
    const dataFimPadrao = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 27);
    const dataInicioPadrao = new Date(
      hoje.getFullYear(),
      hoje.getMonth() - 2,
      28
    );
    const format = (d) => d.toISOString().split("T")[0];
    return { inicio: format(dataInicioPadrao), fim: format(dataFimPadrao) };
  };
  const datasPadrao = calcularDatasPadrao();
  const [dataInicio, setDataInicio] = useState(datasPadrao.inicio);
  const [dataFim, setDataFim] = useState(datasPadrao.fim);

  const dadosResumo = useMemo(() => {
    const funcMap = new Map();
    funcionarios.forEach((f) =>
      funcMap.set(f.nome, {
        cpf: f.cpf,
        salario: f.salario,
        insalubridade: f.insalubridade,
        normais: 0,
        he50: 0,
        he100: 0,
        hn100: 0,
      })
    );
    const LIMITE_DIARIO_MINUTOS = 528;
    const LIMITE_HN_MINUTOS = 420;

    const registrosFiltrados = registros.filter((reg) => {
      if (!dataInicio && !dataFim) return true;
      const dataRegStr = reg.data.split("T")[0];
      if (dataInicio && dataRegStr < dataInicio) return false;
      if (dataFim && dataRegStr > dataFim) return false;
      return true;
    });

    registrosFiltrados.forEach((reg) => {
      const {
        funcionario,
        data,
        entrada,
        saida,
        entrada_almoco,
        saida_almoco,
      } = reg;
      if (
        !funcionario ||
        !data ||
        !entrada ||
        !saida ||
        !funcMap.has(funcionario)
      )
        return;

      const stats = funcMap.get(funcionario);
      const minEntrada = parseTime(entrada);
      const minSaidaAlmoco = parseTime(entrada_almoco);
      const minVoltaAlmoco = parseTime(saida_almoco);
      const minSaida = parseTime(saida);

      let totalMinutosDia;
      if (minSaidaAlmoco === 0 && minVoltaAlmoco === 0) {
        totalMinutosDia =
          minSaida < minEntrada
            ? minSaida + 1440 - minEntrada
            : minSaida - minEntrada;
      } else {
        const minutosManha =
          minSaidaAlmoco < minEntrada
            ? minSaidaAlmoco + 1440 - minEntrada
            : minSaidaAlmoco - minEntrada;
        const minutosTarde =
          minSaida < minVoltaAlmoco
            ? minSaida + 1440 - minVoltaAlmoco
            : minSaida - minVoltaAlmoco;
        totalMinutosDia = minutosManha + minutosTarde;
      }
      if (totalMinutosDia <= 0) return;

      const diaDaSemana = new Date(data).getUTCDay();
      const dataString = new Date(data).toISOString().split("T")[0];
      const isFeriado = FERIADOS.has(dataString);

      if (diaDaSemana === 0 || diaDaSemana === 6 || isFeriado) {
        let minutosNoturnosDoDia = 0;
        if (minSaidaAlmoco === 0 && minVoltaAlmoco === 0) {
          minutosNoturnosDoDia = getMinutosNoturnos(entrada, saida);
        } else {
          minutosNoturnosDoDia =
            getMinutosNoturnos(entrada, entrada_almoco) +
            getMinutosNoturnos(saida_almoco, saida);
        }
        let noturnasParaSoma =
          minutosNoturnosDoDia >= LIMITE_HN_MINUTOS
            ? LIMITE_HN_MINUTOS
            : minutosNoturnosDoDia;
        const minutosDiurnosDoDia = totalMinutosDia - minutosNoturnosDoDia;
        if (minutosDiurnosDoDia > 0) stats.he100 += minutosDiurnosDoDia;
        if (noturnasParaSoma > 0) stats.hn100 += noturnasParaSoma;
      } else {
        let minutosNoturnosDoDia = 0;
        if (minSaidaAlmoco === 0 && minVoltaAlmoco === 0) {
          minutosNoturnosDoDia = getMinutosNoturnos(entrada, saida);
        } else {
          minutosNoturnosDoDia =
            getMinutosNoturnos(entrada, entrada_almoco) +
            getMinutosNoturnos(saida_almoco, saida);
        }
        if (minutosNoturnosDoDia >= LIMITE_HN_MINUTOS) {
          stats.hn100 += LIMITE_HN_MINUTOS;
        } else {
          if (minutosNoturnosDoDia > 0) stats.hn100 += minutosNoturnosDoDia;
          const minutosDiurnosDoDia = totalMinutosDia - minutosNoturnosDoDia;
          if (minutosDiurnosDoDia > LIMITE_DIARIO_MINUTOS) {
            stats.normais += LIMITE_DIARIO_MINUTOS;
            const extraDiurno = minutosDiurnosDoDia - LIMITE_DIARIO_MINUTOS;
            if (extraDiurno <= 120) {
              stats.he50 += extraDiurno;
            } else {
              stats.he50 += 120;
              stats.he100 += extraDiurno - 120;
            }
          } else {
            if (minutosDiurnosDoDia > 0) stats.normais += minutosDiurnosDoDia;
          }
        }
      }
    });
    return Array.from(funcMap.entries()).map(([nome, stats]) => ({
      nome,
      ...stats,
    }));
  }, [registros, funcionarios, dataInicio, dataFim]);

  const handleExport = () => {
    const dataParaExportar = dadosResumo.map((item) => ({
      Funcionário: item.nome,
      CPF: item.cpf,
      Salário: item.salario,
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
    XLSX.writeFile(wb, "ResumoHoras.xlsx");
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-2xl font-semibold text-gray-700">Resumo</h2>
        <button
          onClick={handleExport}
          className="px-4 py-2 bg-green-600 text-white rounded"
        >
          Exportar Excel
        </button>
      </div>
      <div className="flex gap-4 mb-6">
        <input
          type="date"
          value={dataInicio}
          onChange={(e) => setDataInicio(e.target.value)}
          className="border p-2 rounded"
        />
        <input
          type="date"
          value={dataFim}
          onChange={(e) => setDataFim(e.target.value)}
          className="border p-2 rounded"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            {/* CABEÇALHO RESTAURADO COM TODAS AS COLUNAS */}
            <tr>
              <th>Funcionário</th>
              <th>CPF</th>
              <th>Salário</th>
              <th>Insal.</th>
              <th>Horas Normais</th>
              <th>HE 50%</th>
              <th>HE 100%</th>
              <th>HN 100%</th>
              <th>Total Horas</th>
            </tr>
          </thead>
          <tbody>
            {dadosResumo.map((item) => (
              <tr key={item.nome}>
                <td className="px-4 py-2">{item.nome}</td>
                <td className="px-4 py-2">{item.cpf || "--"}</td>
                <td className="px-4 py-2">
                  {item.salario
                    ? item.salario.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })
                    : "--"}
                </td>
                <td className="px-4 py-2">
                  {item.insalubridade ? "Sim" : "Não"}
                </td>
                <td className="px-4 py-2">{formatarMinutos(item.normais)}</td>
                <td className="px-4 py-2">{formatarMinutos(item.he50)}</td>
                <td className="px-4 py-2">{formatarMinutos(item.he100)}</td>
                <td className="px-4 py-2">{formatarMinutos(item.hn100)}</td>
                <td className="px-4 py-2 font-bold">
                  {formatarMinutos(
                    item.normais + item.he50 + item.he100 + item.hn100
                  )}
                </td>
              </tr>
            ))}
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [registroEmEdicao, setRegistroEmEdicao] = useState(null);
  const gerentes = [
    "Marcos",
    "André e Zangão",
    "Osvaldo",
    "Oldair",
    "Douglas",
    "Alan",
    "Ramão",
    "Pivô",
  ];

  const fetchData = async () => {
    try {
      const [resHoras, resFunc] = await Promise.all([
        axios.get(API_URL_HORAS),
        axios.get(API_URL_FUNCIONARIOS),
      ]);
      setRegistros(resHoras.data);
      setFuncionarios(resFunc.data);
      setError(null);
    } catch (err) {
      console.error("Erro inicial:", err);
      setError("Falha ao carregar dados.");
    } finally {
      setLoading(false);
    }
  };

  const fetchRegistros = async () => {
    try {
      const res = await axios.get(API_URL_HORAS);
      setRegistros(res.data);
    } catch (err) {
      console.error(err);
    }
  };
  const fetchFuncionarios = async () => {
    try {
      const res = await axios.get(API_URL_FUNCIONARIOS);
      setFuncionarios(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Socket
  useEffect(() => {
    fetchData();
    const socket = io(SOCKET_URL, { transports: ["websocket"] });
    socket.on("connect", () => console.log("🟢 Conectado ao Socket.IO"));
    socket.on("atualizacao_tabela_horas", () => {
      if (!registroEmEdicao) {
        console.log("🔔 Nova hora!");
        fetchRegistros();
      }
    });
    socket.on("atualizacao_funcionarios", () => {
      console.log("🔔 Funcionários!");
      fetchFuncionarios();
    });
    return () => socket.disconnect();
  }, [registroEmEdicao]);

  const handleDeleteRegistro = async (id) => {
    if (window.confirm("Excluir?")) {
      try {
        await axios.delete(`${API_URL_HORAS}/${id}`);
      } catch (err) {
        alert("Erro.");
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
            onRegistroAdicionado={fetchRegistros}
            registroEmEdicao={registroEmEdicao}
            setRegistroEmEdicao={setRegistroEmEdicao}
            registros={registros}
            funcionarios={funcionarios}
            gerentes={gerentes}
          />
          {!loading && !error && (
            <Tabela
              registros={registros}
              onEdit={handleEditRegistro}
              onDelete={handleDeleteRegistro}
            />
          )}
        </div>
        <div className={view !== "resumo" ? "hidden" : ""}>
          {" "}
          {!loading && (
            <ResumoTabela registros={registros} funcionarios={funcionarios} />
          )}{" "}
        </div>
        <div className={view !== "cadastro" ? "hidden" : ""}>
          {" "}
          {!loading && (
            <CadastroFuncionariosView
              funcionarios={funcionarios}
              onFuncionariosChange={fetchFuncionarios}
            />
          )}{" "}
        </div>
      </div>
    </div>
  );
}
