// Regras do recurso /api/atividades (e das rotas aninhadas em /api/materias/:id/atividades).
const atividades = require("../repositories/atividadesRepository");
const materias = require("../repositories/materiasRepository");
const ApiError = require("../utils/ApiError");

const uid = (req) => req.usuario?.id ?? null;

const exigirAtividade = (a, id) => {
  if (!a) throw ApiError.naoEncontrado(`Atividade ${id} não encontrada.`);
  return a;
};

async function exigirMateria(id, usuarioId) {
  if (!(await materias.buscarPorId(id, usuarioId))) throw ApiError.naoEncontrado(`Matéria ${id} não encontrada.`);
}

async function verificarConflito({ dataLimite, horario, ignorarId = null, usuarioId }) {
  if (!dataLimite || !horario) return;
  const conflito = await atividades.buscarConflitoHorario({ dataLimite, horario, ignorarId, usuarioId });
  if (conflito) {
    throw ApiError.conflito(
      `Conflito de horário: já existe a atividade "${conflito.titulo}" agendada para ${dataLimite.split("-").reverse().join("/")} às ${horario}.`
    );
  }
}

// GET /api/atividades?status=&materiaId=
const listar = async (req, res) => res.status(200).json(await atividades.listar({ ...req.filtros, usuarioId: uid(req) }));

// GET /api/materias/:id/atividades
const listarDaMateria = async (req, res) => {
  await exigirMateria(req.id, uid(req));
  res.status(200).json(await atividades.listar({ materiaId: req.id, usuarioId: uid(req) }));
};

// POST /api/materias/:id/atividades
const criar = async (req, res) => {
  await exigirMateria(req.id, uid(req));
  await verificarConflito({ dataLimite: req.dados.dataLimite, horario: req.dados.horario, usuarioId: uid(req) });
  const nova = await atividades.criar(req.id, req.dados);
  res.status(201).location(`/api/atividades/${nova.id}`).json(nova);
};

// GET /api/atividades/:id
const obter = async (req, res) => res.status(200).json(exigirAtividade(await atividades.buscarPorId(req.id, uid(req)), req.id));

// PUT /api/atividades/:id  (a matéria da atividade não muda)
const substituir = async (req, res) => {
  await verificarConflito({ dataLimite: req.dados.dataLimite, horario: req.dados.horario, ignorarId: req.id, usuarioId: uid(req) });
  res.status(200).json(exigirAtividade(await atividades.atualizar(req.id, req.dados, uid(req)), req.id));
};

// PATCH /api/atividades/:id
const alterar = async (req, res) => {
  const atual = exigirAtividade(await atividades.buscarPorId(req.id, uid(req)), req.id);
  const { id, materiaId, ...campos } = atual;
  const mesclado = { horario: null, ...campos, ...req.dados };
  if (mesclado.status === "pendente") {
    await verificarConflito({ dataLimite: mesclado.dataLimite, horario: mesclado.horario, ignorarId: req.id, usuarioId: uid(req) });
  }
  res.status(200).json(await atividades.atualizar(req.id, mesclado, uid(req)));
};

// DELETE /api/atividades/:id
const excluir = async (req, res) => {
  if (!(await atividades.remover(req.id, uid(req)))) throw ApiError.naoEncontrado(`Atividade ${req.id} não encontrada.`);
  res.status(204).end();
};

module.exports = { listar, listarDaMateria, criar, obter, substituir, alterar, excluir };
