// Testes de integração da API (node --test). Usam um banco temporário.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const dbTemp = path.join(os.tmpdir(), `mystudy-${process.pid}.json`);
process.env.DB_FILE = dbTemp;
process.env.LATENCIA_MS = "0";
fs.writeFileSync(dbTemp, JSON.stringify({ materias: [
  { id: 1, nome: "Algoritmos", topico: "Prova", descricao: "Ordenação." },
  { id: 2, nome: "Redes", topico: "Trabalho", descricao: "OSI." },
] }));

const app = require("../server/app");
let servidor, base;

before(() => new Promise((ok) => { servidor = app.listen(0, () => { base = `http://localhost:${servidor.address().port}`; ok(); }); }));
after(() => { servidor.close(); fs.rmSync(dbTemp, { force: true }); });

const chamar = async (metodo, url, corpo, headers = {}) => {
  const r = await fetch(base + url, {
    method: metodo,
    headers: corpo !== undefined ? { "Content-Type": "application/json", ...headers } : headers,
    body: typeof corpo === "string" ? corpo : corpo !== undefined ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  return { status: r.status, headers: r.headers, corpo: texto ? JSON.parse(texto) : null };
};

test("GET /api/materias lista (200)", async () => {
  const r = await chamar("GET", "/api/materias");
  assert.equal(r.status, 200);
  assert.equal(r.corpo.length, 2);
});

test("GET /api/materias?busca= filtra por nome", async () => {
  const r = await chamar("GET", "/api/materias?busca=alg");
  assert.deepEqual(r.corpo.map((m) => m.nome), ["Algoritmos"]);
});

test("GET /api/materias/:id (200) e inexistente (404)", async () => {
  assert.equal((await chamar("GET", "/api/materias/1")).corpo.nome, "Algoritmos");
  const r = await chamar("GET", "/api/materias/99");
  assert.equal(r.status, 404);
  assert.equal(r.corpo.erro.codigo, "NAO_ENCONTRADO");
});

test("id inválido retorna 400", async () => {
  for (const id of ["abc", "0", "-1", "1.5"]) {
    assert.equal((await chamar("GET", `/api/materias/${id}`)).status, 400, id);
  }
});

test("POST cria (201 + Location)", async () => {
  const r = await chamar("POST", "/api/materias", { nome: "  Banco de Dados ", topico: "Projeto" });
  assert.equal(r.status, 201);
  assert.equal(r.corpo.nome, "Banco de Dados");
  assert.equal(r.corpo.descricao, "");
  assert.equal(r.headers.get("location"), `/api/materias/${r.corpo.id}`);
});

test("POST valida entradas (422) com detalhes por campo", async () => {
  const r = await chamar("POST", "/api/materias", { nome: "   ", topico: 5 });
  assert.equal(r.status, 422);
  assert.equal(r.corpo.erro.codigo, "VALIDACAO");
  assert.deepEqual(r.corpo.erro.detalhes.map((d) => d.campo).sort(), ["nome", "topico"]);
  assert.equal((await chamar("POST", "/api/materias", {})).status, 422);
  assert.equal((await chamar("POST", "/api/materias", { nome: "x".repeat(101) })).status, 422);
});

test("POST com JSON inválido ou corpo não-objeto retorna 400", async () => {
  assert.equal((await chamar("POST", "/api/materias", "{quebrado")).status, 400);
  assert.equal((await chamar("POST", "/api/materias", "[1,2]")).status, 400);
});

test("POST com nome duplicado retorna 409", async () => {
  const r = await chamar("POST", "/api/materias", { nome: "algoritmos" });
  assert.equal(r.status, 409);
  assert.equal(r.corpo.erro.codigo, "CONFLITO");
});

test("PUT substitui (200), 404 e 422", async () => {
  const r = await chamar("PUT", "/api/materias/2", { nome: "Redes de Computadores", topico: "Prova", descricao: "TCP/IP" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { id: 2, nome: "Redes de Computadores", topico: "Prova", descricao: "TCP/IP" });
  assert.equal((await chamar("PUT", "/api/materias/99", { nome: "X" })).status, 404);
  assert.equal((await chamar("PUT", "/api/materias/2", { topico: "só tópico" })).status, 422);
  assert.equal((await chamar("PUT", "/api/materias/2", { nome: "Algoritmos" })).status, 409);
});

test("PATCH altera só o enviado (200), 404 e 422", async () => {
  const r = await chamar("PATCH", "/api/materias/1", { topico: "Trabalho" });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.topico, "Trabalho");
  assert.equal(r.corpo.nome, "Algoritmos");
  assert.equal((await chamar("PATCH", "/api/materias/99", { topico: "x" })).status, 404);
  assert.equal((await chamar("PATCH", "/api/materias/1", {})).status, 422);
  assert.equal((await chamar("PATCH", "/api/materias/1", { id: 9 })).status, 422); // id não é editável
});

test("DELETE remove (204) e depois 404", async () => {
  assert.equal((await chamar("DELETE", "/api/materias/1")).status, 204);
  assert.equal((await chamar("GET", "/api/materias/1")).status, 404);
  assert.equal((await chamar("DELETE", "/api/materias/1")).status, 404);
});

test("rota inexistente na API retorna 404 em JSON", async () => {
  const r = await chamar("GET", "/api/nada");
  assert.equal(r.status, 404);
  assert.equal(r.corpo.erro.codigo, "NAO_ENCONTRADO");
});

test("X-Simular-Erro: 1 retorna 500 no formato padrão", async () => {
  const r = await chamar("GET", "/api/materias", undefined, { "X-Simular-Erro": "1" });
  assert.equal(r.status, 500);
  assert.equal(r.corpo.erro.codigo, "ERRO_SIMULADO");
});

test("front-end é servido e o código do servidor não é exposto", async () => {
  assert.equal((await fetch(`${base}/grade.html`)).status, 200);
  assert.equal((await fetch(`${base}/frontend/js/main.js`)).status, 200);
  assert.equal((await fetch(`${base}/server/db.json`)).status, 404);
  assert.equal((await fetch(`${base}/server/app.js`)).status, 404);
  assert.equal((await fetch(`${base}/package.json`)).status, 404);
});
