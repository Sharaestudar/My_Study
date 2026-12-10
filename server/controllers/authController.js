// Regras de cadastro, login, perfil e recuperação de senha (/api/auth).
const usuarios = require("../repositories/usuariosRepository");
const ApiError = require("../utils/ApiError");
const { gerarHashSenha, verificarSenha, gerarToken } = require("../utils/authToken");

// POST /api/auth/register
const registrar = async (req, res) => {
  const { nome, email, senha } = req.dados;
  const senhaHash = gerarHashSenha(senha);
  const novo = await usuarios.criar({ nome, email, senhaHash });
  const token = gerarToken(novo);
  res.status(201).location(`/api/auth/me`).json({ usuario: novo, token });
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, senha } = req.dados;
  const encontrado = await usuarios.buscarPorEmail(email);
  if (!encontrado || !verificarSenha(senha, encontrado.senhaHash)) {
    throw ApiError.naoAutorizado("E-mail ou senha inválidos.");
  }
  const { senhaHash: _omitido, ...usuario } = encontrado;
  const token = gerarToken(usuario);
  res.status(200).json({ usuario, token });
};

// GET /api/auth/me
const me = async (req, res) => {
  const usuario = await usuarios.buscarPorId(req.usuario.id);
  if (!usuario) throw ApiError.naoEncontrado("Usuário não encontrado.");
  res.status(200).json({ usuario });
};

// POST /api/auth/recuperar-senha
const recuperarSenha = async (req, res) => {
  const { email, novaSenha } = req.dados;
  const encontrado = await usuarios.buscarPorEmail(email);
  if (!encontrado) {
    throw ApiError.naoEncontrado("Nenhuma conta encontrada com este e-mail.");
  }
  await usuarios.atualizarSenha(encontrado.id, gerarHashSenha(novaSenha));
  res.status(200).json({ mensagem: "Senha redefinida com sucesso! Faça login com a nova senha." });
};

module.exports = { registrar, login, me, recuperarSenha };
