// Cria o banco manualmente:  node server/database/init.js
// Recria do zero (apaga os dados):  node server/database/init.js --reset
const fs = require("fs");
const path = require("path");
const { obter, fechar } = require("./connection");

const arquivo = process.env.DB_FILE || path.join(__dirname, "..", "data", "mystudy.db");

if (process.argv.includes("--reset")) {
  for (const sufixo of ["", "-journal", "-wal", "-shm"]) fs.rmSync(arquivo + sufixo, { force: true });
  console.log("Banco anterior removido.");
}

const db = obter();
const n = (tabela) => db.prepare(`SELECT COUNT(*) AS n FROM ${tabela}`).get().n;
console.log(`Banco pronto em ${arquivo}\n  materias: ${n("materias")}\n  atividades: ${n("atividades")}`);
fechar();
