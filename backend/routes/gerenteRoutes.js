const express = require("express");
const router = express.Router();
const gerenteModel = require("../models/gerenteModel");

// GET /api/gerentes
router.get("/", async (req, res) => {
  try {
    const gerentes = await gerenteModel.getAll();
    res.json(gerentes);
  } catch (err) {
    console.error("Erro em GET /api/gerentes:", err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/gerentes
router.post("/", async (req, res) => {
  try {
    const novo = await gerenteModel.create(req.body);
    req.io.emit("atualizacao_gerentes", { acao: "create" });
    res.status(201).json(novo);
  } catch (err) {
    console.error("Erro em POST /api/gerentes:", err);
    if (err.code === "GERENTE_DUPLICADO") {
      return res.status(409).json({ message: err.message });
    }
    if (err.code === "NOME_OBRIGATORIO") {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/gerentes/:id
router.put("/:id", async (req, res) => {
  try {
    const atualizado = await gerenteModel.update(req.params.id, req.body);
    if (atualizado) {
      req.io.emit("atualizacao_gerentes", { acao: "update" });
      req.io.emit("atualizacao_tabela_horas", { acao: "update_gerente" });
      res.json(atualizado);
    } else {
      res.status(404).json({ message: "Gerente não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em PUT /api/gerentes/${req.params.id}:`, err);
    if (err.code === "GERENTE_DUPLICADO") {
      return res.status(409).json({ message: err.message });
    }
    if (err.code === "NOME_OBRIGATORIO") {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/gerentes/:id
router.delete("/:id", async (req, res) => {
  try {
    const deletado = await gerenteModel.delete(req.params.id);
    if (deletado) {
      req.io.emit("atualizacao_gerentes", { acao: "delete" });
      res.json({ message: "Gerente removido com sucesso." });
    } else {
      res.status(404).json({ message: "Gerente não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em DELETE /api/gerentes/${req.params.id}:`, err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
