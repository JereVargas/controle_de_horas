const express = require("express");
const router = express.Router();
const funcModel = require("../models/funcionarioModel");

// GET /api/funcionarios
router.get("/", async (req, res) => {
  try {
    const funcionarios = await funcModel.getAll();
    res.json(funcionarios);
  } catch (err) {
    console.error("Erro em GET /api/funcionarios:", err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/funcionarios
router.post("/", async (req, res) => {
  try {
    const novoFuncionario = await funcModel.create(req.body);

    req.io.emit("atualizacao_funcionarios", { acao: "create" });
    req.io.emit("atualizacao_tabela_horas", { acao: "relink" });

    res.status(201).json(novoFuncionario);
  } catch (err) {
    console.error("Erro em POST /api/funcionarios:", err);
    if (err.code === "FUNCIONARIO_INATIVO") {
      return res.status(409).json({
        code: "FUNCIONARIO_INATIVO",
        message: err.message,
        funcionario: err.funcionario,
      });
    }
    if (err.code === "CPF_DUPLICADO" || err.code === "NOME_DUPLICADO") {
      return res.status(409).json({ code: err.code, message: err.message });
    }
    if (
      err.code === "CAMPOS_OBRIGATORIOS" ||
      err.code === "SALARIO_INVALIDO"
    ) {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/funcionarios/:id/status (Ativar / Inativar)
router.patch("/:id/status", async (req, res) => {
  try {
    const atualizado = await funcModel.setStatusAtivo(
      req.params.id,
      req.body?.ativo
    );
    if (atualizado) {
      req.io.emit("atualizacao_funcionarios", { acao: "status" });
      res.json(atualizado);
    } else {
      res.status(404).json({ message: "Funcionário não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em PATCH /api/funcionarios/${req.params.id}/status:`, err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/funcionarios/:id
router.put("/:id", async (req, res) => {
  try {
    const atualizado = await funcModel.update(req.params.id, req.body);
    if (atualizado) {
      req.io.emit("atualizacao_funcionarios", { acao: "update" });
      req.io.emit("atualizacao_tabela_horas", { acao: "update_funcionario" });

      res.json(atualizado);
    } else {
      res.status(404).json({ message: "Funcionário não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em PUT /api/funcionarios/${req.params.id}:`, err);
    if (err.code === "CPF_DUPLICADO" || err.code === "NOME_DUPLICADO") {
      return res.status(409).json({ code: err.code, message: err.message });
    }
    if (
      err.code === "CAMPOS_OBRIGATORIOS" ||
      err.code === "SALARIO_INVALIDO"
    ) {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/funcionarios/:id
router.delete("/:id", async (req, res) => {
  try {
    const deletado = await funcModel.delete(req.params.id);
    if (deletado) {
      req.io.emit("atualizacao_funcionarios", { acao: "delete" });
      req.io.emit("atualizacao_tabela_horas", { acao: "delete_funcionario" });

      res.json({
        message: "Funcionário e seus registros vinculados foram excluídos.",
      });
    } else {
      res.status(404).json({ message: "Funcionário não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em DELETE /api/funcionarios/${req.params.id}:`, err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
