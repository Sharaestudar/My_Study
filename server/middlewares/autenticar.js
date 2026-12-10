// Middlewares de autenticação via Bearer token.
const { verificarToken } = require("../utils/authToken");
const ApiError = require("../utils/ApiError");

function autenticarOpcional(req, _res, next) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith("Bearer ")) {
    const token = auth.slice(7).trim();
    const usuario = verificarToken(token);
    if (usuario) req.usuario = usuario;
  }
  next();
}

function exigirAutenticacao(req, _res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return next(ApiError.naoAutorizado("Token de autenticação não informado."));
  }
  const usuario = verificarToken(auth.slice(7).trim());
  if (!usuario) {
    return next(ApiError.naoAutorizado("Sessão inválida ou expirada. Faça login novamente."));
  }
  req.usuario = usuario;
  next();
}

module.exports = { autenticarOpcional, exigirAutenticacao };
