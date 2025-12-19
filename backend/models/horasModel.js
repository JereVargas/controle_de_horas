const db = require("../db");

/**
 * Helper para converter valores indefinidos, nulos ou vazios para NULL
 */
const toNull = (val) =>
  val === undefined || val === "" || val === null ? null : val;

const getAll = async () => {
  const [rows] = await db.query(
    "SELECT * FROM horas ORDER BY data DESC, id DESC"
  );
  return rows;
};

const create = async (registro) => {
  const {
    gerente,
    funcionario,
    data,
    entrada,
    saida,
    entrada_almoco,
    saida_almoco,
  } = registro;

  const [result] = await db.query(
    "INSERT INTO horas (gerente, funcionario, data, entrada, saida, entrada_almoco, saida_almoco) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      gerente,
      funcionario,
      data,
      toNull(entrada),
      toNull(saida),
      toNull(entrada_almoco),
      toNull(saida_almoco),
    ]
  );

  const id = result.insertId;
  const [rows] = await db.query("SELECT * FROM horas WHERE id = ?", [id]);
  return rows[0];
};

const update = async (id, registro) => {
  const {
    gerente,
    funcionario,
    data,
    entrada,
    saida,
    entrada_almoco,
    saida_almoco,
  } = registro;

  const [result] = await db.query(
    "UPDATE horas SET gerente = ?, funcionario = ?, data = ?, entrada = ?, saida = ?, entrada_almoco = ?, saida_almoco = ? WHERE id = ?",
    [
      gerente,
      funcionario,
      data,
      toNull(entrada),
      toNull(saida),
      toNull(entrada_almoco),
      toNull(saida_almoco),
      id,
    ]
  );

  if (result.affectedRows === 0) {
    return null; // Não encontrou o registro
  }

  const [rows] = await db.query("SELECT * FROM horas WHERE id = ?", [id]);
  return rows[0];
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
