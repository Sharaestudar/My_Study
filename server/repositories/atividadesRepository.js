// Persistência de atividades (cada atividade pertence a uma matéria).
const { executar } = require("../database/connection");

const SELECT = `SELECT a.id, a.materia_id AS materiaId, a.titulo, a.descricao, a.status,
                       a.data_limite AS dataLimite, a.horario
                FROM atividades a
                JOIN materias m ON m.id = a.materia_id`;

function formatar(row) {
  if (!row) return undefined;
  const obj = {
    id: row.id,
    materiaId: row.materiaId,
    titulo: row.titulo,
    descricao: row.descricao,
    status: row.status,
    dataLimite: row.dataLimite,
  };
  if (row.horario) obj.horario = row.horario;
  return obj;
}

function condicaoUsuario(usuarioId) {
  return usuarioId == null
    ? { sql: "m.usuario_id IS NULL", params: [] }
    : { sql: "m.usuario_id = ?", params: [usuarioId] };
}

function listar({ materiaId, status, usuarioId = null } = {}) {
  const user = condicaoUsuario(usuarioId);
  const condicoes = [user.sql];
  const parametros = [...user.params];
  if (materiaId !== undefined) { condicoes.push("a.materia_id = ?"); parametros.push(materiaId); }
  if (status !== undefined) { condicoes.push("a.status = ?"); parametros.push(status); }
  const where = ` WHERE ${condicoes.join(" AND ")}`;
  return executar((db) => db.prepare(`${SELECT}${where} ORDER BY a.id`).all(...parametros).map(formatar));
}

const buscarPorId = (id, usuarioId = null) =>
  executar((db) => {
    const user = condicaoUsuario(usuarioId);
    const row = db.prepare(`${SELECT} WHERE a.id = ? AND ${user.sql}`).get(id, ...user.params);
    return formatar(row);
  });

const buscarConflitoHorario = ({ dataLimite, horario, ignorarId = null, usuarioId = null }) => {
  if (!dataLimite || !horario) return undefined;
  return executar((db) => {
    const user = condicaoUsuario(usuarioId);
    const params = [dataLimite, horario, ...user.params];
    let filtroId = "";
    if (ignorarId !== null) {
      filtroId = " AND a.id != ?";
      params.push(ignorarId);
    }
    const row = db
      .prepare(`${SELECT} WHERE a.data_limite = ? AND a.horario = ? AND a.status = 'pendente' AND ${user.sql}${filtroId} LIMIT 1`)
      .get(...params);
    return formatar(row);
  });
};

const criar = (materiaId, { titulo, descricao, status, dataLimite, horario = null }) =>
  executar((db) => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO atividades (materia_id, titulo, descricao, status, data_limite, horario) VALUES (?, ?, ?, ?, ?, ?)")
      .run(materiaId, titulo, descricao, status, dataLimite, horario ?? null);
    return formatar(db.prepare(`${SELECT} WHERE a.id = ?`).get(lastInsertRowid));
  });

const atualizar = (id, { titulo, descricao, status, dataLimite, horario = null }, usuarioId = null) =>
  executar((db) => {
    const user = condicaoUsuario(usuarioId);
    const existe = db.prepare(`${SELECT} WHERE a.id = ? AND ${user.sql}`).get(id, ...user.params);
    if (!existe) return undefined;
    db.prepare("UPDATE atividades SET titulo = ?, descricao = ?, status = ?, data_limite = ?, horario = ? WHERE id = ?")
      .run(titulo, descricao, status, dataLimite, horario ?? null, id);
    return formatar(db.prepare(`${SELECT} WHERE a.id = ?`).get(id));
  });

const remover = (id, usuarioId = null) =>
  executar((db) => {
    const user = condicaoUsuario(usuarioId);
    const existe = db.prepare(`${SELECT} WHERE a.id = ? AND ${user.sql}`).get(id, ...user.params);
    if (!existe) return false;
    return db.prepare("DELETE FROM atividades WHERE id = ?").run(id).changes > 0;
  });

module.exports = { listar, buscarPorId, buscarConflitoHorario, criar, atualizar, remover };
