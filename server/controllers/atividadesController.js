// Regras do recurso /api/atividades (e das rotas aninhadas em /api/materias/:id/atividades).
const atividades = require("../repositories/atividadesRepository");
const materias = require("../repositories/materiasRepository");
const ApiError = require("../utils/ApiError");

const exigirAtividade = (a, id) => {
  if (!a) throw ApiError.naoEncontrado(`Atividade ${id} não encontrada.`);
  return a;
};

async function exigirMateria(id) {
  if (!(await materias.buscarPorId(id))) throw ApiError.naoEncontrado(`Matéria ${id} não encontrada.`);
}

// GET /api/atividades?status=&materiaId=
const listar = async (req, res) => res.status(200).json(await atividades.listar(req.filtros));

// GET /api/materias/:id/atividades
const listarDaMateria = async (req, res) => {
  await exigirMateria(req.id);
  res.status(200).json(await atividades.listar({ materiaId: req.id }));
};

// POST /api/materias/:id/atividades
const criar = async (req, res) => {
  await exigirMateria(req.id);
  const nova = await atividades.criar(req.id, req.dados);
  res.status(201).location(`/api/atividades/${nova.id}`).json(nova);
};

// GET /api/atividades/:id
const obter = async (req, res) => res.status(200).json(exigirAtividade(await atividades.buscarPorId(req.id), req.id));

// PUT /api/atividades/:id  (a matéria da atividade não muda)
const substituir = async (req, res) => res.status(200).json(exigirAtividade(await atividades.atualizar(req.id, req.dados), req.id));

// PATCH /api/atividades/:id
const alterar = async (req, res) => {
  const { id, materiaId, ...campos } = exigirAtividade(await atividades.buscarPorId(req.id), req.id);
  res.status(200).json(await atividades.atualizar(req.id, { ...campos, ...req.dados }));
};

// DELETE /api/atividades/:id
const excluir = async (req, res) => {
  if (!(await atividades.remover(req.id))) throw ApiError.naoEncontrado(`Atividade ${req.id} não encontrada.`);
  res.status(204).end();
};

module.exports = { listar, listarDaMateria, criar, obter, substituir, alterar, excluir };
