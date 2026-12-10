// Persistência de usuários (SQLite).
const { executar } = require("../database/connection");

const SELECT_PUBLICO = "SELECT id, nome, email, criado_em AS criadoEm FROM usuarios";

const buscarPorEmail = (email) =>
  executar((db) =>
    db.prepare("SELECT id, nome, email, senha_hash AS senhaHash, criado_em AS criadoEm FROM usuarios WHERE email = ?").get(email)
  );

const buscarPorId = (id) =>
  executar((db) => db.prepare(`${SELECT_PUBLICO} WHERE id = ?`).get(id));

const criar = ({ nome, email, senhaHash }) =>
  executar((db) => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)")
      .run(nome, email, senhaHash);
    return db.prepare(`${SELECT_PUBLICO} WHERE id = ?`).get(lastInsertRowid);
  });

const atualizarSenha = (id, senhaHash) =>
  executar((db) => db.prepare("UPDATE usuarios SET senha_hash = ? WHERE id = ?").run(senhaHash, id).changes > 0);

module.exports = { buscarPorEmail, buscarPorId, criar, atualizarSenha };
