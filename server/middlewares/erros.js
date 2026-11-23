// Tratamento centralizado de erros: toda falha sai no mesmo formato JSON.
// { "erro": { "codigo": "...", "mensagem": "...", "detalhes": [...] } }
const ApiError = require("../utils/ApiError");

const rotaNaoEncontrada = (req, _res, next) =>
  next(ApiError.naoEncontrado(`Rota não encontrada: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
function tratadorDeErros(erro, _req, res, _next) {
  // JSON malformado enviado pelo cliente
  if (erro.type === "entity.parse.failed") {
    erro = ApiError.badRequest("JSON inválido no corpo da requisição.");
  }
  if (erro.type === "entity.too.large") {
    erro = new ApiError(413, "CORPO_MUITO_GRANDE", "O corpo da requisição é grande demais.");
  }

  if (!(erro instanceof ApiError)) {
    console.error(erro);
    erro = new ApiError(500, "ERRO_INTERNO", "Erro interno do servidor.");
  }

  const corpo = { codigo: erro.codigo, mensagem: erro.message };
  if (erro.detalhes) corpo.detalhes = erro.detalhes;
  res.status(erro.status).json({ erro: corpo });
}

module.exports = { rotaNaoEncontrada, tratadorDeErros };
