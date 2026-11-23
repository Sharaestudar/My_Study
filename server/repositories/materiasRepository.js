// Camada de persistência: lê e grava as matérias em um arquivo JSON.
const fs = require("fs");
const path = require("path");

const arquivo = () => process.env.DB_FILE || path.join(__dirname, "..", "db.json");

function ler() {
  return JSON.parse(fs.readFileSync(arquivo(), "utf8")).materias;
}

function gravar(materias) {
  fs.writeFileSync(arquivo(), JSON.stringify({ materias }, null, 2));
}

const listar = () => ler();

const buscarPorId = (id) => ler().find((m) => m.id === id);

const buscarPorNome = (nome) =>
  ler().find((m) => m.nome.toLowerCase() === nome.toLowerCase());

function criar(dados) {
  const materias = ler();
  const nova = { id: materias.reduce((max, m) => Math.max(max, m.id), 0) + 1, ...dados };
  materias.push(nova);
  gravar(materias);
  return nova;
}

function atualizar(id, dados) {
  const materias = ler();
  const indice = materias.findIndex((m) => m.id === id);
  if (indice === -1) return undefined;
  materias[indice] = { id, ...dados };
  gravar(materias);
  return materias[indice];
}

function remover(id) {
  const materias = ler();
  const restantes = materias.filter((m) => m.id !== id);
  if (restantes.length === materias.length) return false;
  gravar(restantes);
  return true;
}

module.exports = { listar, buscarPorId, buscarPorNome, criar, atualizar, remover };
