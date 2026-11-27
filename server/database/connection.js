// Conexão com o SQLite. Cria o arquivo, o schema e os dados de exemplo na primeira execução.
const fs = require("fs");
const path = require("path");
const { traduzirErro } = require("./traduzirErro");

let DatabaseSync;
try {
  ({ DatabaseSync } = require("node:sqlite"));
} catch {
  throw new Error("Este projeto precisa do Node.js 22.13 ou superior (módulo node:sqlite). Versão atual: " + process.version);
}

const lerSql = (nome) => fs.readFileSync(path.join(__dirname, nome), "utf8");
const arquivoPadrao = () => process.env.DB_FILE || path.join(__dirname, "..", "data", "mystudy.db");

let conexao = null;

function abrir(arquivo = arquivoPadrao()) {
  if (arquivo !== ":memory:") fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  const db = new DatabaseSync(arquivo);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");

  // user_version = 0 => banco novo: cria as tabelas e carrega os dados de exemplo (uma única vez)
  if (db.prepare("PRAGMA user_version").get().user_version === 0) {
    db.exec("BEGIN");
    try {
      db.exec(lerSql("schema.sql"));
      db.exec(lerSql("seed.sql"));
      db.exec("PRAGMA user_version = 1");
      db.exec("COMMIT");
    } catch (erro) {
      db.exec("ROLLBACK");
      throw erro;
    }
  }
  return db;
}

// Conexão única e compartilhada (aberta sob demanda).
const obter = () => (conexao ??= abrir());

function fechar() {
  try { conexao?.close(); } catch { /* já estava fechada */ }
  conexao = null;
}

// Executa uma operação de banco traduzindo qualquer falha para um erro HTTP coerente.
function executar(operacao) {
  try {
    return operacao(obter());
  } catch (erro) {
    throw traduzirErro(erro);
  }
}

module.exports = { abrir, obter, fechar, executar };
