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

    // [NOVO] Avisa o frontend que a lista mudou
    req.io.emit("atualizacao_funcionarios", { acao: "create" });

    res.status(201).json(novoFuncionario);
  } catch (err) {
    console.error("Erro em POST /api/funcionarios:", err);
    if (err.code === "CPF_DUPLICADO") {
      return res.status(409).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/funcionarios/:id
router.put("/:id", async (req, res) => {
  try {
    const atualizado = await funcModel.update(req.params.id, req.body);
    if (atualizado) {
      // [NOVO] Avisa o frontend que houve alteração
      req.io.emit("atualizacao_funcionarios", { acao: "update" });

      res.json(atualizado);
    } else {
      res.status(404).json({ message: "Funcionário não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em PUT /api/funcionarios/${req.params.id}:`, err);
    if (err.code === "CPF_DUPLICADO") {
      return res.status(409).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/funcionarios/:id
router.delete("/:id", async (req, res) => {
  try {
    const deletado = await funcModel.delete(req.params.id);
    if (deletado) {
      // [NOVO] Avisa o frontend que houve exclusão
      req.io.emit("atualizacao_funcionarios", { acao: "delete" });

      res.json({ message: "Funcionário deletado com sucesso." });
    } else {
      res.status(404).json({ message: "Funcionário não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em DELETE /api/funcionarios/${req.params.id}:`, err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
