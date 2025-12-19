const express = require("express");
const cors = require("cors");
const http = require("http"); // [NOVO] Importar HTTP
const { Server } = require("socket.io"); // [NOVO] Importar Socket.io
require("dotenv").config();

// Rotas
const horasRoutes = require("./routes/horasRoutes");
const funcionarioRoutes = require("./routes/funcionarioRoutes");

const app = express();
const port = process.env.PORT || 5000;

// [NOVO] Configuração do Servidor com Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Permite conexões de qualquer computador na rede
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

// [NOVO] Middleware para disponibilizar o 'io' em todas as rotas
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Middlewares padrão
app.use(cors());
app.use(express.json());

// Usar as rotas
app.use("/api/horas", horasRoutes);
app.use("/api/funcionarios", funcionarioRoutes);

// Rota de teste
app.get("/", (req, res) => {
  res.send("API de Controle de Horas (com WebSockets) está rodando!");
});

// [IMPORTANTE] Agora usamos server.listen em vez de app.listen
server.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});
