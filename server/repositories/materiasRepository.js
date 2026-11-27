// Persistência de matérias. Único módulo (junto com atividadesRepository) que conhece SQL.
const { executar } = require("../database/connection");

const COLUNAS = "id, nome, topico, descricao";

const listar = () => executar((db) => db.prepare(`SELECT ${COLUNAS} FROM materias ORDER BY id`).all());

const buscarPorId = (id) =>
  executar((db) => db.prepare(`SELECT ${COLUNAS} FROM materias WHERE id = ?`).get(id));

const criar = ({ nome, topico, descricao }) =>
  executar((db) => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO materias (nome, topico, descricao) VALUES (?, ?, ?)")
      .run(nome, topico, descricao);
    return db.prepare(`SELECT ${COLUNAS} FROM materias WHERE id = ?`).get(lastInsertRowid);
  });

const atualizar = (id, { nome, topico, descricao }) =>
  executar((db) => {
    const { changes } = db
      .prepare("UPDATE materias SET nome = ?, topico = ?, descricao = ? WHERE id = ?")
      .run(nome, topico, descricao, id);
    return changes ? db.prepare(`SELECT ${COLUNAS} FROM materias WHERE id = ?`).get(id) : undefined;
  });

// Também apaga as atividades da matéria (ON DELETE CASCADE no schema).
const remover = (id) =>
  executar((db) => db.prepare("DELETE FROM materias WHERE id = ?").run(id).changes > 0);

module.exports = { listar, buscarPorId, criar, atualizar, remover };
