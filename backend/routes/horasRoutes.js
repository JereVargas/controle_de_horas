const express = require("express");
const router = express.Router();
const horasModel = require("../models/horasModel");

// GET /api/horas (Listar todos)
router.get("/", async (req, res) => {
  try {
    const registros = await horasModel.getAll();
    res.json(registros);
  } catch (err) {
    console.error("Erro em GET /api/horas:", err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/horas/lote (Criar vários registros em remessa)
router.post("/lote", async (req, res) => {
  try {
    const { gerente, funcionario, datas } = req.body;
    if (!gerente || !funcionario || !Array.isArray(datas) || datas.length === 0) {
      return res.status(400).json({
        message: "Gerente, funcionário e ao menos uma data são obrigatórios.",
      });
    }

    const resultado = await horasModel.createLote(req.body);
    if (resultado.inseridos > 0) {
      req.io.emit("atualizacao_tabela_horas", {
        acao: "create_lote",
        inseridos: resultado.inseridos,
      });
    }

    res.status(201).json(resultado);
  } catch (err) {
    console.error("Erro em POST /api/horas/lote:", err);
    if (
      err.code === "ALMOCO_INCOMPLETO" ||
      err.code === "HORARIO_INVALIDO" ||
      err.code === "DATAS_OBRIGATORIAS" ||
      err.code === "LIMITE_REMESSA"
    ) {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// POST /api/horas (Criar)
router.post("/", async (req, res) => {
  try {
    const { gerente, funcionario, data } = req.body;
    if (!gerente || !funcionario || !data) {
      return res
        .status(400)
        .json({ message: "Gerente, funcionário e data são obrigatórios." });
    }
    const novoRegistro = await horasModel.create(req.body);

    req.io.emit("atualizacao_tabela_horas", { acao: "create" });

    res.status(201).json(novoRegistro);
  } catch (err) {
    console.error("Erro em POST /api/horas:", err);
    if (err.code === "REGISTRO_DUPLICADO") {
      return res.status(409).json({ message: err.message });
    }
    if (err.code === "ALMOCO_INCOMPLETO" || err.code === "HORARIO_INVALIDO") {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/horas/:id (Atualizar)
router.put("/:id", async (req, res) => {
  try {
    const { gerente, funcionario, data } = req.body;
    if (!gerente || !funcionario || !data) {
      return res
        .status(400)
        .json({ message: "Gerente, funcionário e data são obrigatórios." });
    }
    const id = req.params.id;
    const atualizado = await horasModel.update(id, req.body);

    if (atualizado) {
      req.io.emit("atualizacao_tabela_horas", { acao: "update" });

      res.json(atualizado);
    } else {
      res.status(404).json({ message: "Registro não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em PUT /api/horas/${req.params.id}:`, err);
    if (err.code === "REGISTRO_DUPLICADO") {
      return res.status(409).json({ message: err.message });
    }
    if (err.code === "ALMOCO_INCOMPLETO" || err.code === "HORARIO_INVALIDO") {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/horas/:id (Deletar)
router.delete("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const deletado = await horasModel.delete(id);

    if (deletado) {
      req.io.emit("atualizacao_tabela_horas", { acao: "delete" });

      res.json({ message: "Registro deletado com sucesso." });
    } else {
      res.status(404).json({ message: "Registro não encontrado." });
    }
  } catch (err) {
    console.error(`Erro em DELETE /api/horas/${req.params.id}:`, err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
