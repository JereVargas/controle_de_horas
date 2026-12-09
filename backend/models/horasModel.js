const db = require("../db");

/**
 * Helper para converter valores indefinidos, nulos ou vazios para NULL
 */
const toNull = (val) =>
  val === undefined || val === "" || val === null ? null : String(val).trim();

const parseTimeMinutos = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) {
    return null;
  }
  const partes = timeStr.trim().split(":");
  const h = Number(partes[0]);
  const m = Number(partes[1]);
  if (
    !Number.isInteger(h) ||
    !Number.isInteger(m) ||
    h < 0 ||
    h > 23 ||
    m < 0 ||
    m > 59
  ) {
    return null;
  }
  return h * 60 + m;
};

/**
 * Normaliza e valida consistência cronológica dos horários do turno:
 * - Se entrada_almoco e saida_almoco forem ambos "00:00", trata como sem intervalo (null, null)
 * - Impede almoço preenchido pela metade
 * - Impede entrada == saída ou almoço fora da janela [entrada, saída] / invertido
 */
const validarENormalizarHorarios = ({
  entrada,
  saida,
  entrada_almoco,
  saida_almoco,
}) => {
  const ent = toNull(entrada);
  const sai = toNull(saida);
  let almIni = toNull(entrada_almoco);
  let almFim = toNull(saida_almoco);

  // Caso o operador digite 00:00 nos dois campos de almoço querendo dizer "zerado / sem almoço"
  if (
    almIni &&
    almFim &&
    almIni.substring(0, 5) === "00:00" &&
    almFim.substring(0, 5) === "00:00"
  ) {
    almIni = null;
    almFim = null;
  }

  if ((almIni && !almFim) || (!almIni && almFim)) {
    const error = new Error(
      "Preencha tanto a Entrada Almoço quanto a Saída Almoço, ou deixe ambos em branco."
    );
    error.code = "HORARIO_INVALIDO";
    throw error;
  }

  if ((almIni || almFim) && (!ent || !sai)) {
    const error = new Error(
      "Não é possível informar horário de almoço sem preencher Entrada e Saída."
    );
    error.code = "HORARIO_INVALIDO";
    throw error;
  }

  const minEntrada = ent ? parseTimeMinutos(ent) : null;
  const minSaida = sai ? parseTimeMinutos(sai) : null;
  const minAlmIni = almIni ? parseTimeMinutos(almIni) : null;
  const minAlmFim = almFim ? parseTimeMinutos(almFim) : null;

  if (
    (ent && minEntrada === null) ||
    (sai && minSaida === null) ||
    (almIni && minAlmIni === null) ||
    (almFim && minAlmFim === null)
  ) {
    const error = new Error("Formato de horário inválido. Use HH:MM.");
    error.code = "HORARIO_INVALIDO";
    throw error;
  }

  if (minEntrada !== null && minSaida !== null) {
    if (minEntrada === minSaida) {
      const error = new Error(
        "O horário de Entrada e de Saída não podem ser iguais."
      );
      error.code = "HORARIO_INVALIDO";
      throw error;
    }

    const tEntrada = minEntrada;
    const tSaida = minSaida < tEntrada ? minSaida + 1440 : minSaida;

    if (minAlmIni !== null && minAlmFim !== null) {
      if (minAlmIni === minAlmFim) {
        const error = new Error(
          "Os horários de início e fim do almoço não podem ser iguais. Deixe em branco se não houve intervalo."
        );
        error.code = "HORARIO_INVALIDO";
        throw error;
      }

      const tAlmIni = minAlmIni < tEntrada ? minAlmIni + 1440 : minAlmIni;
      const tAlmFim = minAlmFim < tAlmIni ? minAlmFim + 1440 : minAlmFim;

      if (!(tEntrada < tAlmIni && tAlmIni < tAlmFim && tAlmFim < tSaida)) {
        const error = new Error(
          "O intervalo de almoço está fora da ordem cronológica entre a Entrada e a Saída."
        );
        error.code = "HORARIO_INVALIDO";
        throw error;
      }
    }
  }

  return {
    entradaLimpa: ent,
    saidaLimpa: sai,
    almocoInicioLimpo: almIni,
    almocoFimLimpo: almFim,
  };
};

const normalizarData = (dataVal) => {
  if (!dataVal) return "";
  if (dataVal instanceof Date) {
    return dataVal.toISOString().split("T")[0];
  }
  return String(dataVal).trim().split("T")[0];
};

const normalizarRegistro = (row) => {
  if (!row) return null;
  return {
    ...row,
    id: Number(row.id),
    funcionario_id:
      row.funcionario_id !== null && row.funcionario_id !== undefined
        ? Number(row.funcionario_id)
        : null,
    data: normalizarData(row.data),
  };
};

const resolverFuncionario = async (funcionario_id, funcionarioNome) => {
  if (funcionario_id) {
    const [rows] = await db.query(
      "SELECT id, nome FROM funcionarios WHERE id = ?",
      [funcionario_id]
    );
    if (rows.length > 0) {
      return { id: Number(rows[0].id), nome: rows[0].nome };
    }
  }

  const nomeLimpo = String(funcionarioNome || "").trim();
  if (nomeLimpo) {
    const [rows] = await db.query(
      "SELECT id, nome FROM funcionarios WHERE LOWER(TRIM(nome)) = LOWER(?)",
      [nomeLimpo]
    );
    if (rows.length > 0) {
      return { id: Number(rows[0].id), nome: rows[0].nome };
    }
  }

  return { id: null, nome: nomeLimpo };
};

const checkDuplicidade = async (funcId, funcNome, dataStr, excludeId = null) => {
  let query;
  let params;

  if (funcId) {
    query =
      "SELECT id FROM horas WHERE data = ? AND (funcionario_id = ? OR LOWER(TRIM(funcionario)) = LOWER(?))";
    params = [dataStr, funcId, funcNome];
  } else {
    query =
      "SELECT id FROM horas WHERE data = ? AND LOWER(TRIM(funcionario)) = LOWER(?)";
    params = [dataStr, funcNome];
  }

  if (excludeId) {
    query += " AND id != ?";
    params.push(excludeId);
  }

  const [rows] = await db.query(query, params);
  return rows.length > 0;
};

const getAll = async () => {
  const [rows] = await db.query(
    "SELECT * FROM horas ORDER BY data DESC, id DESC"
  );
  return rows.map(normalizarRegistro);
};

const create = async (registro) => {
  const {
    funcionario_id,
    gerente,
    funcionario,
    data,
    entrada,
    saida,
    entrada_almoco,
    saida_almoco,
  } = registro;

  const dataLimpa = normalizarData(data);
  const gerenteLimpo = String(gerente || "").trim();
  const { entradaLimpa, saidaLimpa, almocoInicioLimpo, almocoFimLimpo } =
    validarENormalizarHorarios({
      entrada,
      saida,
      entrada_almoco,
      saida_almoco,
    });

  const funcResolvido = await resolverFuncionario(funcionario_id, funcionario);

  if (await checkDuplicidade(funcResolvido.id, funcResolvido.nome, dataLimpa)) {
    const error = new Error(
      `Já existe um lançamento para "${funcResolvido.nome}" na data informada.`
    );
    error.code = "REGISTRO_DUPLICADO";
    throw error;
  }

  const [result] = await db.query(
    "INSERT INTO horas (funcionario_id, gerente, funcionario, data, entrada, saida, entrada_almoco, saida_almoco) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [
      funcResolvido.id,
      gerenteLimpo,
      funcResolvido.nome,
      dataLimpa,
      entradaLimpa,
      saidaLimpa,
      almocoInicioLimpo,
      almocoFimLimpo,
    ]
  );

  const id = result.insertId;
  const [rows] = await db.query("SELECT * FROM horas WHERE id = ?", [id]);
  return normalizarRegistro(rows[0]);
};

const update = async (id, registro) => {
  const {
    funcionario_id,
    gerente,
    funcionario,
    data,
    entrada,
    saida,
    entrada_almoco,
    saida_almoco,
  } = registro;

  const dataLimpa = normalizarData(data);
  const gerenteLimpo = String(gerente || "").trim();
  const { entradaLimpa, saidaLimpa, almocoInicioLimpo, almocoFimLimpo } =
    validarENormalizarHorarios({
      entrada,
      saida,
      entrada_almoco,
      saida_almoco,
    });

  const funcResolvido = await resolverFuncionario(funcionario_id, funcionario);

  if (
    await checkDuplicidade(funcResolvido.id, funcResolvido.nome, dataLimpa, id)
  ) {
    const error = new Error(
      `Já existe outro lançamento para "${funcResolvido.nome}" nesta data.`
    );
    error.code = "REGISTRO_DUPLICADO";
    throw error;
  }

  const [result] = await db.query(
    "UPDATE horas SET funcionario_id = ?, gerente = ?, funcionario = ?, data = ?, entrada = ?, saida = ?, entrada_almoco = ?, saida_almoco = ? WHERE id = ?",
    [
      funcResolvido.id,
      gerenteLimpo,
      funcResolvido.nome,
      dataLimpa,
      entradaLimpa,
      saidaLimpa,
      almocoInicioLimpo,
      almocoFimLimpo,
      id,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  const [rows] = await db.query("SELECT * FROM horas WHERE id = ?", [id]);
  return normalizarRegistro(rows[0]);
};

const createLote = async ({
  funcionario_id,
  gerente,
  funcionario,
  datas,
  entrada,
  saida,
  entrada_almoco,
  saida_almoco,
}) => {
  if (!Array.isArray(datas) || datas.length === 0) {
    const error = new Error("Selecione ao menos uma data para lançar em remessa.");
    error.code = "DATAS_OBRIGATORIAS";
    throw error;
  }

  if (datas.length > 366) {
    const error = new Error("O limite máximo por remessa é de 366 dias.");
    error.code = "LIMITE_REMESSA";
    throw error;
  }

  const datasUnicas = [
    ...new Set(
      datas
        .map((d) => normalizarData(d))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    ),
  ].sort();

  if (datasUnicas.length === 0) {
    const error = new Error("Nenhuma data válida foi informada para a remessa.");
    error.code = "DATAS_OBRIGATORIAS";
    throw error;
  }

  const gerenteLimpo = String(gerente || "").trim();
  const { entradaLimpa, saidaLimpa, almocoInicioLimpo, almocoFimLimpo } =
    validarENormalizarHorarios({
      entrada,
      saida,
      entrada_almoco,
      saida_almoco,
    });

  const funcResolvido = await resolverFuncionario(funcionario_id, funcionario);

  let inseridos = 0;
  let ignoradosDuplicados = 0;

  for (const dataLimpa of datasUnicas) {
    const duplicado = await checkDuplicidade(
      funcResolvido.id,
      funcResolvido.nome,
      dataLimpa
    );
    if (duplicado) {
      ignoradosDuplicados += 1;
      continue;
    }

    await db.query(
      "INSERT INTO horas (funcionario_id, gerente, funcionario, data, entrada, saida, entrada_almoco, saida_almoco) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        funcResolvido.id,
        gerenteLimpo,
        funcResolvido.nome,
        dataLimpa,
        entradaLimpa,
        saidaLimpa,
        almocoInicioLimpo,
        almocoFimLimpo,
      ]
    );
    inseridos += 1;
  }

  return {
    inseridos,
    ignoradosDuplicados,
    totalSolicitado: datasUnicas.length,
  };
};

const deleteById = async (id) => {
  const [result] = await db.query("DELETE FROM horas WHERE id = ?", [id]);
  return result.affectedRows > 0;
};

module.exports = {
  getAll,
  create,
  createLote,
  update,
  delete: deleteById,
};
