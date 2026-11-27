// Mapa de rotas de /api/materias (inclui as atividades de cada matéria).
const { Router } = require("express");
const c = require("../controllers/materiasController");
const a = require("../controllers/atividadesController");
const h = require("../utils/asyncHandler");
const { validarCompleta, validarParcial, validarId } = require("../middlewares/validarMateria");
const atividade = require("../middlewares/validarAtividade");

const rotas = Router();

rotas.get("/", h(c.listar));
rotas.post("/", validarCompleta, h(c.criar));
rotas.get("/:id", validarId, h(c.obter));
rotas.put("/:id", validarId, validarCompleta, h(c.substituir));
rotas.patch("/:id", validarId, validarParcial, h(c.alterar));
rotas.delete("/:id", validarId, h(c.excluir));

// Relacionamento 1:N — atividades de uma matéria
rotas.get("/:id/atividades", validarId, h(a.listarDaMateria));
rotas.post("/:id/atividades", validarId, atividade.validarCompleta, h(a.criar));

module.exports = rotas;
