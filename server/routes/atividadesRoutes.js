// Mapa de rotas de /api/atividades.
const { Router } = require("express");
const a = require("../controllers/atividadesController");
const h = require("../utils/asyncHandler");
const { validarId } = require("../middlewares/validarMateria");
const { validarCompleta, validarParcial, validarFiltros } = require("../middlewares/validarAtividade");

const rotas = Router();

rotas.get("/", validarFiltros, h(a.listar));
rotas.get("/:id", validarId, h(a.obter));
rotas.put("/:id", validarId, validarCompleta, h(a.substituir));
rotas.patch("/:id", validarId, validarParcial, h(a.alterar));
rotas.delete("/:id", validarId, h(a.excluir));

module.exports = rotas;
