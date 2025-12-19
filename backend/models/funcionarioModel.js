const db = require("../db");

// Helper para checar CPF duplicado (exceto para o próprio ID durante o update)
const checkCPF = async (cpf, id = null) => {
  let query = "SELECT * FROM funcionarios WHERE cpf = ?";
  const params = [cpf];

  if (id) {
    query += " AND id != ?";
    params.push(id);
  }

  const [rows] = await db.query(query, params);
  return rows.length > 0;
};

const getAll = async () => {
  const [rows] = await db.query("SELECT * FROM funcionarios ORDER BY nome");
  return rows;
};

const create = async (funcionario) => {
  const { nome, cpf, funcao, salario, insalubridade } = funcionario;

  // Validação: Checa se o CPF já existe
  if (await checkCPF(cpf)) {
    const error = new Error("Este CPF já está cadastrado.");
    error.code = "CPF_DUPLICADO";
    throw error;
  }

  const [result] = await db.query(
    "INSERT INTO funcionarios (nome, cpf, funcao, salario, insalubridade) VALUES (?, ?, ?, ?, ?)",
    [nome, cpf, funcao, salario, insalubridade]
  );

  const id = result.insertId;
  const [rows] = await db.query("SELECT * FROM funcionarios WHERE id = ?", [
    id,
  ]);
  return rows[0];
};

const update = async (id, funcionario) => {
  const { nome, cpf, funcao, salario, insalubridade } = funcionario;

  // Validação: Checa se o CPF já existe em OUTRO funcionário
  if (await checkCPF(cpf, id)) {
    const error = new Error(
      "Este CPF já está cadastrado em outro funcionário."
    );
    error.code = "CPF_DUPLICADO";
    throw error;
  }

  const [result] = await db.query(
    "UPDATE funcionarios SET nome = ?, cpf = ?, funcao = ?, salario = ?, insalubridade = ? WHERE id = ?",
    [nome, cpf, funcao, salario, insalubridade, id]
  );

  if (result.affectedRows === 0) {
    return null; // Não encontrou o registro
  }

  const [rows] = await db.query("SELECT * FROM funcionarios WHERE id = ?", [
    id,
  ]);
  return rows[0];
};

const deleteById = async (id) => {
  const [result] = await db.query("DELETE FROM funcionarios WHERE id = ?", [
    id,
  ]);
  return result.affectedRows > 0;
};

module.exports = {
  getAll,
  create,
  update,
  delete: deleteById,
};
