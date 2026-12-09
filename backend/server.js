const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

// Rotas
const horasRoutes = require("./routes/horasRoutes");
const funcionarioRoutes = require("./routes/funcionarioRoutes");
const feriadoRoutes = require("./routes/feriadoRoutes");
const gerenteRoutes = require("./routes/gerenteRoutes");

const app = express();
const port = process.env.PORT || 5000;

// Configuração do Servidor com Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  },
});

// Middleware para disponibilizar o 'io' em todas as rotas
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
app.use("/api/feriados", feriadoRoutes);
app.use("/api/gerentes", gerenteRoutes);

// Rota de teste
app.get("/", (req, res) => {
  res.send("API de Controle de Horas (com WebSockets) está rodando!");
});

server.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});
