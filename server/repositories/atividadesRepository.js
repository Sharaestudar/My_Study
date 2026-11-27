// Persistência de atividades (cada atividade pertence a uma matéria).
const { executar } = require("../database/connection");

const SELECT = `SELECT id, materia_id AS materiaId, titulo, descricao, status, data_limite AS dataLimite
                FROM atividades`;

function listar({ materiaId, status } = {}) {
  const condicoes = [];
  const parametros = [];
  if (materiaId !== undefined) { condicoes.push("materia_id = ?"); parametros.push(materiaId); }
  if (status !== undefined) { condicoes.push("status = ?"); parametros.push(status); }
  const where = condicoes.length ? ` WHERE ${condicoes.join(" AND ")}` : "";
  return executar((db) => db.prepare(`${SELECT}${where} ORDER BY id`).all(...parametros));
}

const buscarPorId = (id) => executar((db) => db.prepare(`${SELECT} WHERE id = ?`).get(id));

const criar = (materiaId, { titulo, descricao, status, dataLimite }) =>
  executar((db) => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO atividades (materia_id, titulo, descricao, status, data_limite) VALUES (?, ?, ?, ?, ?)")
      .run(materiaId, titulo, descricao, status, dataLimite);
    return db.prepare(`${SELECT} WHERE id = ?`).get(lastInsertRowid);
  });

const atualizar = (id, { titulo, descricao, status, dataLimite }) =>
  executar((db) => {
    const { changes } = db
      .prepare("UPDATE atividades SET titulo = ?, descricao = ?, status = ?, data_limite = ? WHERE id = ?")
      .run(titulo, descricao, status, dataLimite, id);
    return changes ? db.prepare(`${SELECT} WHERE id = ?`).get(id) : undefined;
  });

const remover = (id) =>
  executar((db) => db.prepare("DELETE FROM atividades WHERE id = ?").run(id).changes > 0);

module.exports = { listar, buscarPorId, criar, atualizar, remover };
