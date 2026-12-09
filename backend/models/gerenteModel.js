const db = require("../db");

const normalizarGerente = (row) => {
  if (!row) return null;
  return {
    id: Number(row.id),
    nome: String(row.nome || "").trim(),
  };
};

const checkDuplicado = async (nome, excludeId = null) => {
  let query =
    "SELECT id FROM gerentes WHERE LOWER(TRIM(nome)) = LOWER(TRIM(?))";
  const params = [nome];
  if (excludeId) {
    query += " AND id != ?";
    params.push(excludeId);
  }
  const [rows] = await db.query(query, params);
  return rows.length > 0;
};

const getById = async (id) => {
  const [rows] = await db.query("SELECT * FROM gerentes WHERE id = ?", [id]);
  return normalizarGerente(rows[0]);
};

const getAll = async () => {
  const [rows] = await db.query("SELECT * FROM gerentes ORDER BY nome ASC");
  return rows.map(normalizarGerente);
};

const create = async ({ nome }) => {
  const nomeLimpo = String(nome || "").trim();
  if (!nomeLimpo) {
    const error = new Error("O nome do gerente é obrigatório.");
    error.code = "NOME_OBRIGATORIO";
    throw error;
  }

  if (await checkDuplicado(nomeLimpo)) {
    const error = new Error("Este gerente já está cadastrado.");
    error.code = "GERENTE_DUPLICADO";
    throw error;
  }

  const [result] = await db.query("INSERT INTO gerentes (nome) VALUES (?)", [
    nomeLimpo,
  ]);
  return getById(result.insertId);
};

const update = async (id, { nome }) => {
  const atual = await getById(id);
  if (!atual) return null;

  const nomeLimpo = String(nome || "").trim();
  if (!nomeLimpo) {
    const error = new Error("O nome do gerente é obrigatório.");
    error.code = "NOME_OBRIGATORIO";
    throw error;
  }

  if (await checkDuplicado(nomeLimpo, id)) {
    const error = new Error("Já existe outro gerente com este nome.");
    error.code = "GERENTE_DUPLICADO";
    throw error;
  }

  await db.query("UPDATE gerentes SET nome = ? WHERE id = ?", [nomeLimpo, id]);

  // Atualiza registros de horas existentes para manter consistência ao renomear
  await db.query(
    "UPDATE horas SET gerente = ? WHERE LOWER(TRIM(gerente)) = LOWER(?)",
    [nomeLimpo, atual.nome]
  );

  return getById(id);
};

const deleteById = async (id) => {
  const [result] = await db.query("DELETE FROM gerentes WHERE id = ?", [id]);
  return result.affectedRows > 0;
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteById,
};
