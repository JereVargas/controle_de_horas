const db = require("../db");

/**
 * Helper para converter valores indefinidos, nulos ou vazios para NULL
 */
const toNull = (val) =>
  val === undefined || val === "" || val === null ? null : String(val).trim();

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
  const almocoInicio = toNull(entrada_almoco);
  const almocoFim = toNull(saida_almoco);

  if ((almocoInicio && !almocoFim) || (!almocoInicio && almocoFim)) {
    const error = new Error(
      "Preencha tanto a entrada quanto a saída do almoço, ou deixe ambos em branco."
    );
    error.code = "ALMOCO_INCOMPLETO";
    throw error;
  }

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
      toNull(entrada),
      toNull(saida),
      almocoInicio,
      almocoFim,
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
  const almocoInicio = toNull(entrada_almoco);
  const almocoFim = toNull(saida_almoco);

  if ((almocoInicio && !almocoFim) || (!almocoInicio && almocoFim)) {
    const error = new Error(
      "Preencha tanto a entrada quanto a saída do almoço, ou deixe ambos em branco."
    );
    error.code = "ALMOCO_INCOMPLETO";
    throw error;
  }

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
      toNull(entrada),
      toNull(saida),
      almocoInicio,
      almocoFim,
      id,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  const [rows] = await db.query("SELECT * FROM horas WHERE id = ?", [id]);
  return normalizarRegistro(rows[0]);
};

const deleteById = async (id) => {
  const [result] = await db.query("DELETE FROM horas WHERE id = ?", [id]);
  return result.affectedRows > 0;
};

module.exports = {
  getAll,
  create,
  update,
  delete: deleteById,
};
