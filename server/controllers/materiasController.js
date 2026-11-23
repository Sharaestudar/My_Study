// Regras de cada operação do recurso /api/materias.
const repo = require("../repositories/materiasRepository");
const ApiError = require("../utils/ApiError");

const exigir = (materia, id) => {
  if (!materia) throw ApiError.naoEncontrado(`Matéria ${id} não encontrada.`);
  return materia;
};

function garantirNomeUnico(nome, idAtual) {
  const existente = repo.buscarPorNome(nome);
  if (existente && existente.id !== idAtual) {
    throw ApiError.conflito(`Já existe uma matéria com o nome "${existente.nome}".`);
  }
}

// GET /api/materias?busca=texto
const listar = (req, res) => {
  const busca = String(req.query.busca ?? "").trim().toLowerCase();
  const materias = repo.listar().filter((m) => m.nome.toLowerCase().includes(busca));
  res.status(200).json(materias);
};

// GET /api/materias/:id
const obter = (req, res) => res.status(200).json(exigir(repo.buscarPorId(req.id), req.id));

// POST /api/materias
const criar = (req, res) => {
  garantirNomeUnico(req.dados.nome);
  const nova = repo.criar(req.dados);
  res.status(201).location(`/api/materias/${nova.id}`).json(nova);
};

// PUT /api/materias/:id  (substitui todos os campos)
const substituir = (req, res) => {
  exigir(repo.buscarPorId(req.id), req.id);
  garantirNomeUnico(req.dados.nome, req.id);
  res.status(200).json(repo.atualizar(req.id, req.dados));
};

// PATCH /api/materias/:id  (altera só os campos enviados)
const alterar = (req, res) => {
  const atual = exigir(repo.buscarPorId(req.id), req.id);
  if (req.dados.nome) garantirNomeUnico(req.dados.nome, req.id);
  const { id, ...campos } = atual;
  res.status(200).json(repo.atualizar(req.id, { ...campos, ...req.dados }));
};

// DELETE /api/materias/:id
const excluir = (req, res) => {
  if (!repo.remover(req.id)) throw ApiError.naoEncontrado(`Matéria ${req.id} não encontrada.`);
  res.status(204).end();
};

module.exports = { listar, obter, criar, substituir, alterar, excluir };
