// Validação das entradas de autenticação (/api/auth).
const ApiError = require("../utils/ApiError");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function exigirObjeto(corpo) {
  if (corpo === null || typeof corpo !== "object" || Array.isArray(corpo)) {
    throw ApiError.badRequest("O corpo da requisição deve ser um objeto JSON.");
  }
}

const validarRegistro = (req, _res, next) => {
  exigirObjeto(req.body);
  const { nome, email, senha } = req.body;
  const detalhes = [];

  const nomeLimpo = typeof nome === "string" ? nome.trim() : "";
  const emailLimpo = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!nomeLimpo) detalhes.push({ campo: "nome", mensagem: "O nome é obrigatório." });
  else if (nomeLimpo.length < 2 || nomeLimpo.length > 100) {
    detalhes.push({ campo: "nome", mensagem: "O nome deve ter entre 2 e 100 caracteres." });
  }

  if (!emailLimpo) detalhes.push({ campo: "email", mensagem: "O e-mail é obrigatório." });
  else if (!EMAIL_RE.test(emailLimpo) || emailLimpo.length > 150) {
    detalhes.push({ campo: "email", mensagem: "Informe um e-mail válido." });
  }

  if (typeof senha !== "string" || senha.length < 8) {
    detalhes.push({ campo: "senha", mensagem: "A senha deve ter pelo menos 8 caracteres." });
  }

  if (detalhes.length) throw ApiError.validacao(detalhes);
  req.dados = { nome: nomeLimpo, email: emailLimpo, senha };
  next();
};

const validarLogin = (req, _res, next) => {
  exigirObjeto(req.body);
  const { email, senha } = req.body;
  const detalhes = [];

  const emailLimpo = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!emailLimpo) detalhes.push({ campo: "email", mensagem: "O e-mail é obrigatório." });
  if (typeof senha !== "string" || senha.length === 0) {
    detalhes.push({ campo: "senha", mensagem: "A senha é obrigatória." });
  }

  if (detalhes.length) throw ApiError.validacao(detalhes);
  req.dados = { email: emailLimpo, senha };
  next();
};

const validarRecuperacao = (req, _res, next) => {
  exigirObjeto(req.body);
  const { email, novaSenha } = req.body;
  const detalhes = [];

  const emailLimpo = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!emailLimpo || !EMAIL_RE.test(emailLimpo)) {
    detalhes.push({ campo: "email", mensagem: "Informe um e-mail cadastrado válido." });
  }
  if (typeof novaSenha !== "string" || novaSenha.length < 8) {
    detalhes.push({ campo: "novaSenha", mensagem: "A nova senha deve ter pelo menos 8 caracteres." });
  }

  if (detalhes.length) throw ApiError.validacao(detalhes);
  req.dados = { email: emailLimpo, novaSenha };
  next();
};

module.exports = { validarRegistro, validarLogin, validarRecuperacao };
