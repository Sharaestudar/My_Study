// Mapa de rotas de /api/auth.
const { Router } = require("express");
const c = require("../controllers/authController");
const h = require("../utils/asyncHandler");
const { validarRegistro, validarLogin, validarRecuperacao } = require("../middlewares/validarAuth");
const { exigirAutenticacao } = require("../middlewares/autenticar");

const rotas = Router();

rotas.post("/register", validarRegistro, h(c.registrar));
rotas.post("/login", validarLogin, h(c.login));
rotas.get("/me", exigirAutenticacao, h(c.me));
rotas.post("/recuperar-senha", validarRecuperacao, h(c.recuperarSenha));

module.exports = rotas;
