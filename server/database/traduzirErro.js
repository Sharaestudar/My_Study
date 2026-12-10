// Fronteira entre o banco e a API: converte erros do driver SQLite em erros HTTP
// coerentes. É o ÚNICO lugar que conhece códigos de erro do SQLite.
const ApiError = require("../utils/ApiError");

const SQLITE = { UNIQUE: 2067, PRIMARY_KEY: 1555, FOREIGN_KEY: 787, NOT_NULL: 1299, CHECK: 275 };
const OCUPADO = [5, 6];                 // SQLITE_BUSY, SQLITE_LOCKED
const INDISPONIVEL = [8, 10, 11, 13, 14, 26]; // readonly, I/O, corrupto, cheio, não abre, não é banco

function traduzirErro(erro) {
  if (erro instanceof ApiError) return erro;

  // Conexão já fechada ou inválida
  if (erro.code === "ERR_INVALID_STATE") {
    return new ApiError(503, "BANCO_INDISPONIVEL", "O banco de dados está indisponível.");
  }
  if (erro.code !== "ERR_SQLITE_ERROR") return erro;

  const { errcode = 0, message = "" } = erro;

  if (errcode === SQLITE.UNIQUE || errcode === SQLITE.PRIMARY_KEY) {
    const [, tabela, coluna] = message.match(/failed: (\w+)\.(\w+)/) || [];
    if (tabela === "usuarios" && coluna === "email") {
      return ApiError.conflito("Já existe uma conta cadastrada com este e-mail.");
    }
    if (tabela === "materias" && coluna === "nome") {
      return ApiError.conflito("Já existe uma matéria com esse nome.");
    }
    return ApiError.conflito("Já existe um registro com esses dados.");
  }
  if (errcode === SQLITE.FOREIGN_KEY) {
    return new ApiError(409, "INTEGRIDADE_REFERENCIAL",
      "A operação viola um relacionamento entre registros (a referência informada não existe).");
  }
  if (errcode === SQLITE.NOT_NULL || errcode === SQLITE.CHECK) {
    return ApiError.validacao([{ campo: "corpo", mensagem: "Os dados violam uma regra do banco de dados." }]);
  }

  const primario = errcode & 0xff;
  if (OCUPADO.includes(primario)) {
    return new ApiError(503, "BANCO_OCUPADO", "O banco de dados está ocupado. Tente novamente em instantes.");
  }
  if (INDISPONIVEL.includes(primario)) {
    console.error("[banco]", erro);
    return new ApiError(503, "BANCO_INDISPONIVEL", "O banco de dados está indisponível.");
  }

  console.error("[banco]", erro);
  return new ApiError(500, "ERRO_PERSISTENCIA", "Erro ao acessar o banco de dados.");
}

module.exports = { traduzirErro };
