// Apoio às demonstrações do front-end (Etapa 05):
//  - latência artificial, para o estado "Carregando..." ficar visível;
//  - cabeçalho X-Simular-Erro: 1 força um erro 500.
const ApiError = require("../utils/ApiError");

const latencia = (req, _res, next) => {
  const ms = Number(process.env.LATENCIA_MS ?? 800);
  ms > 0 ? setTimeout(next, ms) : next();
};

const erroSimulado = (req, _res, next) =>
  req.headers["x-simular-erro"] === "1"
    ? next(new ApiError(500, "ERRO_SIMULADO", "Erro interno simulado pelo servidor."))
    : next();

module.exports = { latencia, erroSimulado };
