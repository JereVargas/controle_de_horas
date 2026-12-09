const db = require("../db");

const normalizarLinha = (row) => {
  if (!row) return null;
  return {
    ...row,
    id: Number(row.id),
    salario: row.salario !== null && row.salario !== undefined ? Number(row.salario) : 0,
    insalubridade: Boolean(Number(row.insalubridade) || row.insalubridade === true),
  };
};

const apenasDigitos = (str) => String(str || "").replace(/\D/g, "");

// Helper para checar CPF duplicado (compara tanto texto exato quanto apenas dígitos)
const checkCPF = async (cpf, id = null) => {
  const digitos = apenasDigitos(cpf);
  let query = "SELECT id, cpf FROM funcionarios";
  const params = [];

  if (id) {
    query += " WHERE id != ?";
    params.push(id);
  }

  const [rows] = await db.query(query, params);
  return rows.some((r) => {
    const rDigitos = apenasDigitos(r.cpf);
    if (digitos && rDigitos) {
      return digitos === rDigitos;
    }
    return String(r.cpf).trim() === String(cpf).trim();
  });
};

// Helper para checar Nome duplicado (case-insensitive)
const checkNome = async (nome, id = null) => {
  let query =
    "SELECT id FROM funcionarios WHERE LOWER(TRIM(nome)) = LOWER(TRIM(?))";
  const params = [nome];
  if (id) {
    query += " AND id != ?";
    params.push(id);
  }
  const [rows] = await db.query(query, params);
  return rows.length > 0;
};

const getById = async (id) => {
  const [rows] = await db.query("SELECT * FROM funcionarios WHERE id = ?", [id]);
  return normalizarLinha(rows[0]);
};

const getAll = async () => {
  const [rows] = await db.query("SELECT * FROM funcionarios ORDER BY nome");
  return rows.map(normalizarLinha);
};

const create = async (funcionario) => {
  const nomeLimpo = String(funcionario.nome || "").trim();
  const cpfLimpo = String(funcionario.cpf || "").trim();
  const funcaoLimpa = funcionario.funcao ? String(funcionario.funcao).trim() : "";
  const salarioNum =
    funcionario.salario === "" || funcionario.salario === null || funcionario.salario === undefined
      ? 0
      : Number(funcionario.salario);
  const insalubridadeBool = Boolean(funcionario.insalubridade);

  if (!nomeLimpo || !cpfLimpo) {
    const error = new Error("Nome e CPF são obrigatórios.");
    error.code = "CAMPOS_OBRIGATORIOS";
    throw error;
  }

  if (Number.isNaN(salarioNum) || salarioNum < 0) {
    const error = new Error("Salário inválido.");
    error.code = "SALARIO_INVALIDO";
    throw error;
  }

  // Validação: Checa se o CPF ou Nome já existe
  if (await checkCPF(cpfLimpo)) {
    const error = new Error("Este CPF já está cadastrado.");
    error.code = "CPF_DUPLICADO";
    throw error;
  }
  if (await checkNome(nomeLimpo)) {
    const error = new Error("Já existe um funcionário cadastrado com este nome.");
    error.code = "NOME_DUPLICADO";
    throw error;
  }

  const [result] = await db.query(
    "INSERT INTO funcionarios (nome, cpf, funcao, salario, insalubridade) VALUES (?, ?, ?, ?, ?)",
    [nomeLimpo, cpfLimpo, funcaoLimpa, salarioNum, insalubridadeBool]
  );

  const id = result.insertId;

  // Vincula eventuais registros antigos de horas que tinham o mesmo nome sem ID
  await db.query(
    "UPDATE horas SET funcionario_id = ?, funcionario = ? WHERE funcionario_id IS NULL AND LOWER(TRIM(funcionario)) = LOWER(?)",
    [id, nomeLimpo, nomeLimpo]
  );

  return getById(id);
};

const update = async (id, funcionario) => {
  const atual = await getById(id);
  if (!atual) {
    return null;
  }

  const nomeLimpo = String(funcionario.nome || "").trim();
  const cpfLimpo = String(funcionario.cpf || "").trim();
  const funcaoLimpa = funcionario.funcao ? String(funcionario.funcao).trim() : "";
  const salarioNum =
    funcionario.salario === "" || funcionario.salario === null || funcionario.salario === undefined
      ? 0
      : Number(funcionario.salario);
  const insalubridadeBool = Boolean(funcionario.insalubridade);

  if (!nomeLimpo || !cpfLimpo) {
    const error = new Error("Nome e CPF são obrigatórios.");
    error.code = "CAMPOS_OBRIGATORIOS";
    throw error;
  }

  if (Number.isNaN(salarioNum) || salarioNum < 0) {
    const error = new Error("Salário inválido.");
    error.code = "SALARIO_INVALIDO";
    throw error;
  }

  // Validação: Checa se o CPF ou Nome já existe em OUTRO funcionário
  if (await checkCPF(cpfLimpo, id)) {
    const error = new Error(
      "Este CPF já está cadastrado em outro funcionário."
    );
    error.code = "CPF_DUPLICADO";
    throw error;
  }
  if (await checkNome(nomeLimpo, id)) {
    const error = new Error(
      "Já existe outro funcionário cadastrado com este nome."
    );
    error.code = "NOME_DUPLICADO";
    throw error;
  }

  await db.query(
    "UPDATE funcionarios SET nome = ?, cpf = ?, funcao = ?, salario = ?, insalubridade = ? WHERE id = ?",
    [nomeLimpo, cpfLimpo, funcaoLimpa, salarioNum, insalubridadeBool, id]
  );

  // Propaga a atualização de nome e vínculo para os registros de horas existentes
  await db.query(
    "UPDATE horas SET funcionario = ?, funcionario_id = ? WHERE funcionario_id = ? OR LOWER(TRIM(funcionario)) = LOWER(?)",
    [nomeLimpo, Number(id), Number(id), atual.nome]
  );

  return getById(id);
};

const deleteById = async (id) => {
  // Desvincula o ID antes de remover (compatível com SQLite e MySQL) mantendo o nome histórico no registro
  await db.query("UPDATE horas SET funcionario_id = NULL WHERE funcionario_id = ?", [
    id,
  ]);
  const [result] = await db.query("DELETE FROM funcionarios WHERE id = ?", [
    id,
  ]);
  return result.affectedRows > 0;
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteById,
};
