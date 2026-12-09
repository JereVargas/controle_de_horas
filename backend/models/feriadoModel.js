const fs = require("fs");
const path = require("path");
const db = require("../db");

const normalizarData = (dataVal) => {
  if (!dataVal) return "";
  if (dataVal instanceof Date) {
    return dataVal.toISOString().split("T")[0];
  }
  return String(dataVal).trim().split("T")[0];
};

const normalizarFeriado = (row) => {
  if (!row) return null;
  return {
    id: Number(row.id),
    data: normalizarData(row.data),
    descricao: row.descricao || "",
  };
};

// Cálculo do Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher) em UTC
const calcularPascoaUTC = (ano) => {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(ano, mes - 1, dia));
};

const somarDiasUTC = (dateUtc, dias) => {
  const dt = new Date(
    Date.UTC(
      dateUtc.getUTCFullYear(),
      dateUtc.getUTCMonth(),
      dateUtc.getUTCDate() + dias
    )
  );
  return dt.toISOString().split("T")[0];
};

const ehAnoBissexto = (ano) =>
  (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;

// Mantém os arquivos feriadosPadrao.js (backend e frontend) sincronizados quando possível (ambiente local)
const sincronizarVetorCodigo = async () => {
  try {
    const [rows] = await db.query(
      "SELECT data, descricao FROM feriados ORDER BY data ASC"
    );
    const lista = rows.map((r) => ({
      data: normalizarData(r.data),
      descricao: r.descricao || "",
    }));
    const jsonLista = JSON.stringify(lista, null, 2);

    const conteudoBackend = `// Vetor padrão de feriados (nacionais e estaduais/municipais configurados no projeto)\nconst FERIADOS_PADRAO = ${jsonLista};\n\nmodule.exports = FERIADOS_PADRAO;\n`;
    fs.writeFileSync(
      path.join(__dirname, "..", "feriadosPadrao.js"),
      conteudoBackend,
      "utf8"
    );

    const frontendPath = path.join(
      __dirname,
      "..",
      "..",
      "frontend",
      "src",
      "feriadosPadrao.js"
    );
    if (fs.existsSync(path.dirname(frontendPath))) {
      const conteudoFrontend = `// Vetor de feriados no código (atualizado automaticamente ao cadastrar novos feriados)\nexport const FERIADOS_INICIAIS = ${jsonLista};\n`;
      fs.writeFileSync(frontendPath, conteudoFrontend, "utf8");
    }
  } catch {
    // Em containers somente-leitura, apenas ignora pois o banco já persistiu os dados
  }
};

const getAll = async () => {
  const [rows] = await db.query("SELECT * FROM feriados ORDER BY data ASC");
  return rows.map(normalizarFeriado);
};

const create = async ({ data, descricao }) => {
  const dataLimpa = normalizarData(data);
  const descLimpa = descricao ? String(descricao).trim() : null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataLimpa)) {
    const error = new Error("Informe uma data válida no formato AAAA-MM-DD.");
    error.code = "DATA_INVALIDA";
    throw error;
  }

  const [existentes] = await db.query(
    "SELECT id FROM feriados WHERE data = ?",
    [dataLimpa]
  );
  if (existentes.length > 0) {
    const error = new Error("Esta data já está cadastrada como feriado.");
    error.code = "FERIADO_DUPLICADO";
    throw error;
  }

  const [result] = await db.query(
    "INSERT INTO feriados (data, descricao) VALUES (?, ?)",
    [dataLimpa, descLimpa]
  );

  await sincronizarVetorCodigo();

  const [rows] = await db.query("SELECT * FROM feriados WHERE id = ?", [
    result.insertId,
  ]);
  return normalizarFeriado(rows[0]);
};

/**
 * Gera automaticamente todos os feriados para um ano destino:
 * - Reaproveita os feriados fixos (inclusive municipais/estaduais) do ano mais recente cadastrado
 * - Recalcula automaticamente os feriados móveis (Sexta-feira Santa, Corpus Christi, Carnaval, Páscoa)
 */
const gerarParaAno = async (anoInput) => {
  const anoDestino = Number(anoInput);
  if (
    !Number.isInteger(anoDestino) ||
    anoDestino < 2000 ||
    anoDestino > 2100
  ) {
    const error = new Error("Informe um ano válido entre 2000 e 2100.");
    error.code = "ANO_INVALIDO";
    throw error;
  }

  const todos = await getAll();
  const datasExistentes = new Set(todos.map((f) => f.data));

  // Descobre o ano base mais recente (diferente do anoDestino) para copiar os feriados fixos locais
  const anosCadastrados = [
    ...new Set(
      todos
        .map((f) => Number(f.data.slice(0, 4)))
        .filter((a) => Number.isInteger(a) && a !== anoDestino)
    ),
  ].sort((a, b) => b - a);

  const pascoaDestino = calcularPascoaUTC(anoDestino);
  const candidatos = [];

  if (anosCadastrados.length > 0) {
    const anoBase = anosCadastrados[0];
    const feriadosBase = todos.filter((f) =>
      f.data.startsWith(`${anoBase}-`)
    );
    const pascoaBase = calcularPascoaUTC(anoBase);

    const mapaMoveisBase = new Map([
      [somarDiasUTC(pascoaBase, -48), -48], // Segunda de Carnaval
      [somarDiasUTC(pascoaBase, -47), -47], // Terça de Carnaval
      [somarDiasUTC(pascoaBase, -2), -2], // Sexta-feira Santa
      [somarDiasUTC(pascoaBase, 0), 0], // Páscoa
      [somarDiasUTC(pascoaBase, 60), 60], // Corpus Christi
    ]);

    for (const item of feriadosBase) {
      const descLower = (item.descricao || "").toLowerCase();
      let novaData = null;

      if (mapaMoveisBase.has(item.data)) {
        novaData = somarDiasUTC(pascoaDestino, mapaMoveisBase.get(item.data));
      } else if (
        descLower.includes("sexta-feira santa") ||
        descLower.includes("paixão de cristo")
      ) {
        novaData = somarDiasUTC(pascoaDestino, -2);
      } else if (descLower.includes("corpus christi")) {
        novaData = somarDiasUTC(pascoaDestino, 60);
      } else if (descLower.includes("carnaval")) {
        novaData = somarDiasUTC(pascoaDestino, -47);
      } else {
        // Feriado fixo (nacional, estadual ou municipal)
        const mesDia = item.data.slice(5);
        if (mesDia === "02-29" && !ehAnoBissexto(anoDestino)) {
          continue;
        }
        novaData = `${anoDestino}-${mesDia}`;
      }

      candidatos.push({
        data: novaData,
        descricao: item.descricao || null,
      });
    }
  } else {
    // Fallback padrão caso o banco esteja totalmente vazio
    const fixosPadrao = [
      ["01-01", "Confraternização Universal"],
      ["04-21", "Tiradentes"],
      ["05-01", "Dia do Trabalhador"],
      ["09-07", "Independência do Brasil"],
      ["10-11", "Divisão do Estado"],
      ["10-12", "Nossa Senhora Aparecida"],
      ["11-02", "Finados"],
      ["11-15", "Proclamação da República"],
      ["11-20", "Dia da Consciência Negra"],
      ["12-08", "Feriado Municipal (08/12)"],
      ["12-20", "Feriado Municipal (20/12)"],
      ["12-25", "Natal"],
    ];
    for (const [mesDia, desc] of fixosPadrao) {
      candidatos.push({ data: `${anoDestino}-${mesDia}`, descricao: desc });
    }
    candidatos.push({
      data: somarDiasUTC(pascoaDestino, -2),
      descricao: "Sexta-feira Santa",
    });
    candidatos.push({
      data: somarDiasUTC(pascoaDestino, 60),
      descricao: "Corpus Christi",
    });
  }

  let inseridos = 0;
  for (const cand of candidatos) {
    if (!datasExistentes.has(cand.data)) {
      await db.query(
        "INSERT INTO feriados (data, descricao) VALUES (?, ?)",
        [cand.data, cand.descricao]
      );
      datasExistentes.add(cand.data);
      inseridos += 1;
    }
  }

  if (inseridos > 0) {
    await sincronizarVetorCodigo();
  }

  return {
    ano: String(anoDestino),
    inseridos,
  };
};

const deleteById = async (id) => {
  const [result] = await db.query("DELETE FROM feriados WHERE id = ?", [id]);
  if (result.affectedRows > 0) {
    await sincronizarVetorCodigo();
    return true;
  }
  return false;
};

module.exports = {
  getAll,
  create,
  gerarParaAno,
  delete: deleteById,
};
