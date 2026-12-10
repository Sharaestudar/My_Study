// Persistência de matérias. Único módulo (junto com atividadesRepository) que conhece SQL.
const { executar } = require("../database/connection");

const COLUNAS = "id, nome, topico, descricao";

function filtroUsuario(usuarioId) {
  return usuarioId == null
    ? { clausula: "usuario_id IS NULL", params: [] }
    : { clausula: "usuario_id = ?", params: [usuarioId] };
}

const listar = (usuarioId = null) =>
  executar((db) => {
    const { clausula, params } = filtroUsuario(usuarioId);
    return db.prepare(`SELECT ${COLUNAS} FROM materias WHERE ${clausula} ORDER BY id`).all(...params);
  });

const buscarPorId = (id, usuarioId = null) =>
  executar((db) => {
    const { clausula, params } = filtroUsuario(usuarioId);
    return db.prepare(`SELECT ${COLUNAS} FROM materias WHERE id = ? AND ${clausula}`).get(id, ...params);
  });

const criar = ({ nome, topico, descricao }, usuarioId = null) =>
  executar((db) => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO materias (usuario_id, nome, topico, descricao) VALUES (?, ?, ?, ?)")
      .run(usuarioId, nome, topico, descricao);
    return db.prepare(`SELECT ${COLUNAS} FROM materias WHERE id = ?`).get(lastInsertRowid);
  });

const atualizar = (id, { nome, topico, descricao }, usuarioId = null) =>
  executar((db) => {
    const { clausula, params } = filtroUsuario(usuarioId);
    const { changes } = db
      .prepare(`UPDATE materias SET nome = ?, topico = ?, descricao = ? WHERE id = ? AND ${clausula}`)
      .run(nome, topico, descricao, id, ...params);
    return changes ? db.prepare(`SELECT ${COLUNAS} FROM materias WHERE id = ?`).get(id) : undefined;
  });

// Também apaga as atividades da matéria (ON DELETE CASCADE no schema).
const remover = (id, usuarioId = null) =>
  executar((db) => {
    const { clausula, params } = filtroUsuario(usuarioId);
    return db.prepare(`DELETE FROM materias WHERE id = ? AND ${clausula}`).run(id, ...params).changes > 0;
  });

module.exports = { listar, buscarPorId, criar, atualizar, remover };
