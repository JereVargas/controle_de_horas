const db = require("../db");

const normalizarLinha = (row) => {
  if (!row) return null;
  return {
    ...row,
    id: Number(row.id),
    salario:
      row.salario !== null && row.salario !== undefined
        ? Number(row.salario)
        : 0,
    insalubridade: Boolean(
      Number(row.insalubridade) || row.insalubridade === true
    ),
    ativo:
      row.ativo === undefined || row.ativo === null
        ? true
        : Boolean(Number(row.ativo) || row.ativo === true),
    total_registros:
      row.total_registros !== undefined ? Number(row.total_registros) : undefined,
  };
};

const apenasDigitos = (str) => String(str || "").replace(/\D/g, "");

// Busca funcionário existente com o mesmo CPF (retorna o registro encontrado ou null)
const findByCPF = async (cpf, excludeId = null) => {
  const digitos = apenasDigitos(cpf);
  let query = "SELECT * FROM funcionarios";
  const params = [];

  if (excludeId) {
    query += " WHERE id != ?";
    params.push(excludeId);
  }

  const [rows] = await db.query(query, params);
  const match = rows.find((r) => {
    const rDigitos = apenasDigitos(r.cpf);
    if (digitos && rDigitos) {
      return digitos === rDigitos;
    }
    return String(r.cpf).trim() === String(cpf).trim();
  });
  return normalizarLinha(match);
};

// Busca funcionário existente com o mesmo Nome (case-insensitive)
const findByNome = async (nome, excludeId = null) => {
  let query =
    "SELECT * FROM funcionarios WHERE LOWER(TRIM(nome)) = LOWER(TRIM(?))";
  const params = [nome];
  if (excludeId) {
    query += " AND id != ?";
    params.push(excludeId);
  }
  const [rows] = await db.query(query, params);
  return normalizarLinha(rows[0]);
};

const QUERY_COM_CONTAGEM = `
  SELECT
    f.*,
    (
      SELECT COUNT(*)
      FROM horas h
      WHERE h.funcionario_id = f.id
         OR (h.funcionario_id IS NULL AND LOWER(TRIM(h.funcionario)) = LOWER(TRIM(f.nome)))
    ) AS total_registros
  FROM funcionarios f
`;

const getById = async (id) => {
  const [rows] = await db.query(`${QUERY_COM_CONTAGEM} WHERE f.id = ?`, [id]);
  return normalizarLinha(rows[0]);
};

const getAll = async () => {
  const [rows] = await db.query(
    `${QUERY_COM_CONTAGEM} ORDER BY f.ativo DESC, f.nome ASC`
  );
  return rows.map(normalizarLinha);
};

const create = async (funcionario) => {
  const nomeLimpo = String(funcionario.nome || "").trim();
  const cpfLimpo = String(funcionario.cpf || "").trim();
  const funcaoLimpa = funcionario.funcao ? String(funcionario.funcao).trim() : "";
  const salarioNum =
    funcionario.salario === "" ||
    funcionario.salario === null ||
    funcionario.salario === undefined
      ? 0
      : Number(funcionario.salario);
  const insalubridadeBool = Boolean(funcionario.insalubridade);
  const ativoBool =
    funcionario.ativo === undefined ? true : Boolean(funcionario.ativo);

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

  // Checa se o CPF já existe (diferenciando funcionário ativo vs inativo para readmissão)
  const existenteCPF = await findByCPF(cpfLimpo);
  if (existenteCPF) {
    if (!existenteCPF.ativo) {
      const error = new Error(
        `Este CPF pertence ao funcionário inativo "${existenteCPF.nome}". Você pode reativar (readmitir) o cadastro existente.`
      );
      error.code = "FUNCIONARIO_INATIVO";
      error.funcionario = existenteCPF;
      throw error;
    }
    const error = new Error("Este CPF já está cadastrado em um funcionário ativo.");
    error.code = "CPF_DUPLICADO";
    throw error;
  }

  const existenteNome = await findByNome(nomeLimpo);
  if (existenteNome) {
    if (!existenteNome.ativo) {
      const error = new Error(
        `Já existe um funcionário inativo chamado "${existenteNome.nome}". Você pode reativar (readmitir) o cadastro existente.`
      );
      error.code = "FUNCIONARIO_INATIVO";
      error.funcionario = existenteNome;
      throw error;
    }
    const error = new Error("Já existe um funcionário cadastrado com este nome.");
    error.code = "NOME_DUPLICADO";
    throw error;
  }

  const [result] = await db.query(
    "INSERT INTO funcionarios (nome, cpf, funcao, salario, insalubridade, ativo) VALUES (?, ?, ?, ?, ?, ?)",
    [nomeLimpo, cpfLimpo, funcaoLimpa, salarioNum, insalubridadeBool, ativoBool]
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

  const nomeLimpo =
    funcionario.nome !== undefined
      ? String(funcionario.nome || "").trim()
      : atual.nome;
  const cpfLimpo =
    funcionario.cpf !== undefined
      ? String(funcionario.cpf || "").trim()
      : atual.cpf;
  const funcaoLimpa =
    funcionario.funcao !== undefined
      ? String(funcionario.funcao || "").trim()
      : atual.funcao || "";
  const salarioNum =
    funcionario.salario === undefined
      ? atual.salario
      : funcionario.salario === "" || funcionario.salario === null
      ? 0
      : Number(funcionario.salario);
  const insalubridadeBool =
    funcionario.insalubridade !== undefined
      ? Boolean(funcionario.insalubridade)
      : atual.insalubridade;
  const ativoBool =
    funcionario.ativo !== undefined ? Boolean(funcionario.ativo) : atual.ativo;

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
  if (await findByCPF(cpfLimpo, id)) {
    const error = new Error(
      "Este CPF já está cadastrado em outro funcionário."
    );
    error.code = "CPF_DUPLICADO";
    throw error;
  }
  if (await findByNome(nomeLimpo, id)) {
    const error = new Error(
      "Já existe outro funcionário cadastrado com este nome."
    );
    error.code = "NOME_DUPLICADO";
    throw error;
  }

  await db.query(
    "UPDATE funcionarios SET nome = ?, cpf = ?, funcao = ?, salario = ?, insalubridade = ?, ativo = ? WHERE id = ?",
    [
      nomeLimpo,
      cpfLimpo,
      funcaoLimpa,
      salarioNum,
      insalubridadeBool,
      ativoBool,
      id,
    ]
  );

  // Propaga a atualização de nome e vínculo para todos os registros de horas desse funcionário
  await db.query(
    "UPDATE horas SET funcionario = ?, funcionario_id = ? WHERE funcionario_id = ? OR LOWER(TRIM(funcionario)) = LOWER(?)",
    [nomeLimpo, Number(id), Number(id), atual.nome]
  );

  return getById(id);
};

const setStatusAtivo = async (id, ativo) => {
  const atual = await getById(id);
  if (!atual) return null;

  await db.query("UPDATE funcionarios SET ativo = ? WHERE id = ?", [
    Boolean(ativo),
    id,
  ]);
  return getById(id);
};

/**
 * Exclusão definitiva: remove o funcionário E todos os registros de horas vinculados a ele,
 * garantindo que nunca fiquem registros órfãos perdidos na tabela de horas.
 * (Para desligamento mantendo histórico, utiliza-se setStatusAtivo(id, false)).
 */
const deleteById = async (id) => {
  const atual = await getById(id);
  if (!atual) return false;

  await db.query(
    "DELETE FROM horas WHERE funcionario_id = ? OR (funcionario_id IS NULL AND LOWER(TRIM(funcionario)) = LOWER(?))",
    [id, atual.nome]
  );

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
  setStatusAtivo,
  delete: deleteById,
};
