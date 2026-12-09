const path = require("path");
require("dotenv").config();
const FERIADOS_PADRAO = require("./feriadosPadrao");

const GERENTES_PADRAO = [
  "Marcos",
  "André e Zangão",
  "Osvaldo",
  "Oldair",
  "Douglas",
  "Alan",
  "Ramão",
  "Pivô",
];

// Se DB_HOST estiver definido (ex: Docker/produção), usa MySQL normalmente.
// Caso contrário, usa SQLite local (node:sqlite) para desenvolvimento/revisão sem MySQL.
if (process.env.DB_HOST) {
  const mysql = require("mysql2/promise");

  const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "controle_horas",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true, // Evita conversão de DATE/TIME para Date com fuso horário incorreto
  });

  const inicializarSchemaMySQL = async () => {
    const connection = await pool.getConnection();
    try {
      console.log("Conexão com o banco de dados MySQL estabelecida.");

      // Garante tabela de feriados
      await connection.query(`
        CREATE TABLE IF NOT EXISTS feriados (
          id INT AUTO_INCREMENT PRIMARY KEY,
          data DATE NOT NULL UNIQUE,
          descricao VARCHAR(255) NULL
        )
      `);

      // Garante tabela de gerentes
      await connection.query(`
        CREATE TABLE IF NOT EXISTS gerentes (
          id INT AUTO_INCREMENT PRIMARY KEY,
          nome VARCHAR(255) NOT NULL UNIQUE
        )
      `);

      // Garante coluna ativo na tabela funcionarios (suporte a desligamento/readmissão)
      const [colsFuncAtivo] = await connection.query(
        "SHOW COLUMNS FROM funcionarios LIKE 'ativo'"
      );
      if (colsFuncAtivo.length === 0) {
        await connection.query(
          "ALTER TABLE funcionarios ADD COLUMN ativo BOOLEAN NOT NULL DEFAULT TRUE"
        );
      }

      // Garante coluna funcionario_id na tabela horas (migração compatível com bancos existentes)
      const [cols] = await connection.query(
        "SHOW COLUMNS FROM horas LIKE 'funcionario_id'"
      );
      if (cols.length === 0) {
        await connection.query(
          "ALTER TABLE horas ADD COLUMN funcionario_id INT NULL AFTER id"
        );
      }

      // Vincula registros antigos pelo nome do funcionário
      await connection.query(`
        UPDATE horas h
        INNER JOIN funcionarios f ON TRIM(LOWER(f.nome)) = TRIM(LOWER(h.funcionario))
        SET h.funcionario_id = f.id
        WHERE h.funcionario_id IS NULL
      `);

      // Popula feriados padrão caso a tabela esteja vazia
      const [countRows] = await connection.query(
        "SELECT COUNT(*) AS total FROM feriados"
      );
      if (countRows[0].total === 0) {
        for (const item of FERIADOS_PADRAO) {
          await connection.query(
            "INSERT IGNORE INTO feriados (data, descricao) VALUES (?, ?)",
            [item.data, item.descricao]
          );
        }
      }

      // Popula gerentes padrão caso a tabela esteja vazia
      const [countGerentes] = await connection.query(
        "SELECT COUNT(*) AS total FROM gerentes"
      );
      if (countGerentes[0].total === 0) {
        for (const nomeGerente of GERENTES_PADRAO) {
          await connection.query(
            "INSERT IGNORE INTO gerentes (nome) VALUES (?)",
            [nomeGerente]
          );
        }
      }
    } finally {
      connection.release();
    }
  };

  inicializarSchemaMySQL().catch((err) => {
    console.error("Erro ao conectar/migrar o banco de dados MySQL:", err.message);
  });

  module.exports = pool;
} else {
  const { DatabaseSync } = require("node:sqlite");
  const dbPath = path.join(__dirname, "controle_horas.db");
  const sqlite = new DatabaseSync(dbPath);

  // Cria as tabelas no mesmo formato do init.sql
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS funcionarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      cpf TEXT NOT NULL UNIQUE,
      funcao TEXT,
      salario REAL DEFAULT 0,
      insalubridade INTEGER DEFAULT 0,
      ativo INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS horas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      funcionario_id INTEGER NULL,
      gerente TEXT NOT NULL,
      funcionario TEXT NOT NULL,
      data TEXT NOT NULL,
      entrada TEXT NULL,
      saida TEXT NULL,
      entrada_almoco TEXT NULL,
      saida_almoco TEXT NULL
    );

    CREATE TABLE IF NOT EXISTS feriados (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      data TEXT NOT NULL UNIQUE,
      descricao TEXT NULL
    );

    CREATE TABLE IF NOT EXISTS gerentes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL UNIQUE
    );
  `);

  // Migração para banco SQLite já existente sem coluna ativo em funcionarios
  const colunasFunc = sqlite.prepare("PRAGMA table_info(funcionarios)").all();
  const temColunaAtivo = colunasFunc.some((col) => col.name === "ativo");
  if (!temColunaAtivo) {
    sqlite.exec(
      "ALTER TABLE funcionarios ADD COLUMN ativo INTEGER NOT NULL DEFAULT 1;"
    );
  }

  // Migração para banco SQLite já existente sem coluna funcionario_id
  const colunasHoras = sqlite.prepare("PRAGMA table_info(horas)").all();
  const temFuncionarioId = colunasHoras.some(
    (col) => col.name === "funcionario_id"
  );
  if (!temFuncionarioId) {
    sqlite.exec("ALTER TABLE horas ADD COLUMN funcionario_id INTEGER NULL;");
  }

  // Popula dados fictícios se o banco estiver vazio
  const countFunc = sqlite
    .prepare("SELECT COUNT(*) AS total FROM funcionarios")
    .get().total;
  const countHoras = sqlite
    .prepare("SELECT COUNT(*) AS total FROM horas")
    .get().total;

  if (countFunc === 0 && countHoras === 0) {
    const insertFunc = sqlite.prepare(
      "INSERT INTO funcionarios (nome, cpf, funcao, salario, insalubridade) VALUES (?, ?, ?, ?, ?)"
    );
    const funcionariosSeed = [
      ["Carlos Eduardo Silva", "123.456.789-01", "Operador de Máquinas", 2850.0, 1],
      ["Mariana Souza Oliveira", "234.567.890-12", "Auxiliar Administrativo", 2200.0, 0],
      ["João Pedro Santos", "345.678.901-23", "Técnico de Manutenção", 3400.0, 1],
      ["Fernanda Lima Costa", "456.789.012-34", "Supervisora de Campo", 4100.0, 0],
      ["Rafael Almeida Pereira", "567.890.123-45", "Motorista", 2950.0, 0],
    ];
    for (const f of funcionariosSeed) {
      insertFunc.run(...f);
    }

    const insertHora = sqlite.prepare(
      "INSERT INTO horas (gerente, funcionario, data, entrada, saida, entrada_almoco, saida_almoco) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    const horasSeed = [
      ["Marcos", "Carlos Eduardo Silva", "2026-12-01", "07:00", "17:00", "12:00", "13:00"],
      ["Osvaldo", "Mariana Souza Oliveira", "2026-12-01", "08:00", "17:30", "12:00", "13:00"],
      ["Douglas", "João Pedro Santos", "2026-12-02", "07:30", "18:30", "12:00", "13:00"],
      ["Alan", "Fernanda Lima Costa", "2026-12-03", "08:00", "17:00", "12:00", "13:00"],
      ["Marcos", "Carlos Eduardo Silva", "2026-12-05", "08:00", "14:00", null, null],
      ["Ramão", "Rafael Almeida Pereira", "2026-12-06", "21:00", "04:00", "00:00", "01:00"],
      ["Oldair", "João Pedro Santos", "2026-12-07", "07:00", "16:30", "11:30", "12:30"],
    ];
    for (const h of horasSeed) {
      insertHora.run(...h);
    }
    console.log("Banco SQLite local inicializado com dados fictícios.");
  }

  // Vincula registros de horas existentes ao ID do funcionário correspondente
  sqlite.exec(`
    UPDATE horas
    SET funcionario_id = (
      SELECT f.id
      FROM funcionarios f
      WHERE LOWER(TRIM(f.nome)) = LOWER(TRIM(horas.funcionario))
      LIMIT 1
    )
    WHERE funcionario_id IS NULL;
  `);

  // Popula feriados padrão se a tabela estiver vazia
  const countFeriados = sqlite
    .prepare("SELECT COUNT(*) AS total FROM feriados")
    .get().total;
  if (countFeriados === 0) {
    const insertFeriado = sqlite.prepare(
      "INSERT OR IGNORE INTO feriados (data, descricao) VALUES (?, ?)"
    );
    for (const item of FERIADOS_PADRAO) {
      insertFeriado.run(item.data, item.descricao);
    }
  }

  // Popula gerentes padrão se a tabela estiver vazia
  const countGerentes = sqlite
    .prepare("SELECT COUNT(*) AS total FROM gerentes")
    .get().total;
  if (countGerentes === 0) {
    const insertGerente = sqlite.prepare(
      "INSERT OR IGNORE INTO gerentes (nome) VALUES (?)"
    );
    for (const nomeGerente of GERENTES_PADRAO) {
      insertGerente.run(nomeGerente);
    }
  }

  console.log(`Conexão com o banco SQLite local estabelecida (${dbPath}).`);

  const normalizeParam = (val) => {
    if (val === undefined || val === null) return null;
    if (typeof val === "boolean") return val ? 1 : 0;
    return val;
  };

  module.exports = {
    async query(sql, params = []) {
      const normalized = params.map(normalizeParam);
      const stmt = sqlite.prepare(sql);
      if (/^\s*SELECT/i.test(sql)) {
        const rows = stmt.all(...normalized);
        return [rows];
      }
      const info = stmt.run(...normalized);
      return [
        {
          insertId: Number(info.lastInsertRowid),
          affectedRows: info.changes,
        },
      ];
    },
  };
}
