// Mapa de rotas do recurso /api/materias.
const { Router } = require("express");
const c = require("../controllers/materiasController");
const { validarCompleta, validarParcial, validarId } = require("../middlewares/validarMateria");

const rotas = Router();

rotas.get("/", c.listar);
rotas.post("/", validarCompleta, c.criar);
rotas.get("/:id", validarId, c.obter);
rotas.put("/:id", validarId, validarCompleta, c.substituir);
rotas.patch("/:id", validarId, validarParcial, c.alterar);
rotas.delete("/:id", validarId, c.excluir);

module.exports = rotas;
