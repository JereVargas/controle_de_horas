const mysql = require("mysql2/promise");
require("dotenv").config();

// Cria um "pool" de conexões com o banco
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "", // Sua senha do MySQL
  database: process.env.DB_NAME || "controle_horas",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Testa a conexão (opcional, mas recomendado)
pool
  .getConnection()
  .then((connection) => {
    console.log("Conexão com o banco de dados MySQL estabelecida.");
    connection.release(); // Libera a conexão de volta para o pool
  })
  .catch((err) => {
    console.error("Erro ao conectar com o banco de dados:", err.message);
  });

module.exports = pool;
