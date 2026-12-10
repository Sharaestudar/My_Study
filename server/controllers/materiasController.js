// Regras de cada operação do recurso /api/materias.
// Só fala com o repositório: não conhece SQL nem o banco usado.
const repo = require("../repositories/materiasRepository");
const ApiError = require("../utils/ApiError");

const uid = (req) => req.usuario?.id ?? null;

const exigir = (materia, id) => {
  if (!materia) throw ApiError.naoEncontrado(`Matéria ${id} não encontrada.`);
  return materia;
};

// GET /api/materias?busca=texto
const listar = async (req, res) => {
  const busca = String(req.query.busca ?? "").trim().toLowerCase();
  const materias = (await repo.listar(uid(req))).filter((m) => m.nome.toLowerCase().includes(busca));
  res.status(200).json(materias);
};

// GET /api/materias/:id
const obter = async (req, res) => res.status(200).json(exigir(await repo.buscarPorId(req.id, uid(req)), req.id));

// POST /api/materias   (nome repetido => 409, garantido pelo índice único do banco)
const criar = async (req, res) => {
  const nova = await repo.criar(req.dados, uid(req));
  res.status(201).location(`/api/materias/${nova.id}`).json(nova);
};

// PUT /api/materias/:id  (substitui todos os campos)
const substituir = async (req, res) => res.status(200).json(exigir(await repo.atualizar(req.id, req.dados, uid(req)), req.id));

// PATCH /api/materias/:id  (altera só os campos enviados)
const alterar = async (req, res) => {
  const { id, ...campos } = exigir(await repo.buscarPorId(req.id, uid(req)), req.id);
  res.status(200).json(await repo.atualizar(req.id, { ...campos, ...req.dados }, uid(req)));
};

// DELETE /api/materias/:id  (apaga também as atividades da matéria)
const excluir = async (req, res) => {
  if (!(await repo.remover(req.id, uid(req)))) throw ApiError.naoEncontrado(`Matéria ${req.id} não encontrada.`);
  res.status(204).end();
};

module.exports = { listar, obter, criar, substituir, alterar, excluir };
