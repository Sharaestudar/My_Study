// Erro com status HTTP e código legível, tratado pelo middleware de erros.
class ApiError extends Error {
  constructor(status, codigo, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
    this.detalhes = detalhes;
  }

  static badRequest(mensagem, detalhes) { return new ApiError(400, "REQUISICAO_INVALIDA", mensagem, detalhes); }
  static naoAutorizado(mensagem = "Autenticação necessária.") { return new ApiError(401, "NAO_AUTORIZADO", mensagem); }
  static validacao(detalhes) { return new ApiError(422, "VALIDACAO", "Os dados enviados são inválidos.", detalhes); }
  static naoEncontrado(mensagem) { return new ApiError(404, "NAO_ENCONTRADO", mensagem); }
  static conflito(mensagem) { return new ApiError(409, "CONFLITO", mensagem); }
}

module.exports = ApiError;
