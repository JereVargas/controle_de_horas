const express = require("express");
const router = express.Router();
const feriadoModel = require("../models/feriadoModel");

// GET /api/feriados
router.get("/", async (req, res) => {
  try {
    const feriados = await feriadoModel.getAll();
    res.json(feriados);
  } catch (err) {
    console.error("Erro em GET /api/feriados:", err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/feriados/gerar-ano
router.post("/gerar-ano", async (req, res) => {
  try {
    const resultado = await feriadoModel.gerarParaAno(req.body?.ano);
    req.io.emit("atualizacao_feriados", {
      acao: "gerar_ano",
      ano: resultado.ano,
    });
    res.status(201).json(resultado);
  } catch (err) {
    console.error("Erro em POST /api/feriados/gerar-ano:", err);
    if (err.code === "ANO_INVALIDO") {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// POST /api/feriados
router.post("/", async (req, res) => {
  try {
    const novoFeriado = await feriadoModel.create(req.body);
    req.io.emit("atualizacao_feriados", { acao: "create" });
    res.status(201).json(novoFeriado);
  } catch (err) {
    console.error("Erro em POST /api/feriados:", err);
    if (err.code === "FERIADO_DUPLICADO") {
      return res.status(409).json({ message: err.message });
    }
    if (err.code === "DATA_INVALIDA") {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/feriados/:id
router.delete("/:id", async (req, res) => {
  try {
    const deletado = await feriadoModel.delete(req.params.id);
    if (deletado) {
      req.io.emit("atualizacao_feriados", { acao: "delete" });
      res.json({ message: "Feriado removido com sucesso." });
    } else {
      res.status(404).json({ message: "Feriado não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em DELETE /api/feriados/${req.params.id}:`, err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
