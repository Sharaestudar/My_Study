// Testes do relacionamento matéria 1:N atividades, do CRUD de atividades e dos erros de persistência.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const dbTemp = path.join(os.tmpdir(), `mystudy-ativ-${process.pid}.db`);
process.env.DB_FILE = dbTemp;
process.env.LATENCIA_MS = "0";

const app = require("../server/app");
const { fechar, obter } = require("../server/database/connection");
let servidor, base;

before(() => new Promise((ok) => { servidor = app.listen(0, () => { base = `http://localhost:${servidor.address().port}`; ok(); }); }));
after(() => { servidor.close(); fechar(); fs.rmSync(dbTemp, { force: true }); });

const chamar = async (metodo, url, corpo) => {
  const r = await fetch(base + url, {
    method: metodo,
    headers: corpo !== undefined ? { "Content-Type": "application/json" } : {},
    body: typeof corpo === "string" ? corpo : corpo !== undefined ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  return { status: r.status, headers: r.headers, corpo: texto ? JSON.parse(texto) : null };
};

test("o banco novo já vem com as matérias e atividades de exemplo", async () => {
  assert.equal((await chamar("GET", "/api/materias")).corpo.length, 2);
  assert.equal((await chamar("GET", "/api/atividades")).corpo.length, 3);
});

test("GET /api/materias/:id/atividades lista só as da matéria", async () => {
  const r = await chamar("GET", "/api/materias/1/atividades");
  assert.equal(r.status, 200);
  assert.equal(r.corpo.length, 2);
  assert.ok(r.corpo.every((a) => a.materiaId === 1));
  assert.equal((await chamar("GET", "/api/materias/99/atividades")).status, 404);
});

test("GET /api/atividades filtra por status e materiaId", async () => {
  const pend = await chamar("GET", "/api/atividades?status=pendente");
  assert.equal(pend.corpo.length, 2);
  assert.equal((await chamar("GET", "/api/atividades?materiaId=2")).corpo.length, 1);
  assert.equal((await chamar("GET", "/api/atividades?status=feito")).status, 400);
  assert.equal((await chamar("GET", "/api/atividades?materiaId=abc")).status, 400);
});

test("POST /api/materias/:id/atividades cria (201 + Location) com padrões", async () => {
  const r = await chamar("POST", "/api/materias/2/atividades", { titulo: "  Montar laboratório " });
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo, { id: r.corpo.id, materiaId: 2, titulo: "Montar laboratório", descricao: "", status: "pendente", dataLimite: null });
  assert.equal(r.headers.get("location"), `/api/atividades/${r.corpo.id}`);
});

test("POST em matéria inexistente retorna 404", async () => {
  assert.equal((await chamar("POST", "/api/materias/99/atividades", { titulo: "x" })).status, 404);
});

test("POST valida título, status e data (422 com detalhes)", async () => {
  const r = await chamar("POST", "/api/materias/1/atividades", { titulo: "", status: "feito", dataLimite: "2026-02-30" });
  assert.equal(r.status, 422);
  assert.deepEqual(r.corpo.erro.detalhes.map((d) => d.campo).sort(), ["dataLimite", "status", "titulo"]);
  assert.equal((await chamar("POST", "/api/materias/1/atividades", {})).status, 422);
  assert.equal((await chamar("POST", "/api/materias/1/atividades", { titulo: "x".repeat(121) })).status, 422);
  assert.equal((await chamar("POST", "/api/materias/1/atividades", "{quebrado")).status, 400);
});

test("GET /api/atividades/:id (200), 404 e 400", async () => {
  assert.equal((await chamar("GET", "/api/atividades/1")).corpo.titulo, "Revisar ordenação");
  assert.equal((await chamar("GET", "/api/atividades/999")).status, 404);
  assert.equal((await chamar("GET", "/api/atividades/abc")).status, 400);
});

test("PUT substitui tudo, mantém a matéria e limpa a data com null", async () => {
  const r = await chamar("PUT", "/api/atividades/1", { titulo: "Revisar tudo", status: "concluida", dataLimite: null });
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { id: 1, materiaId: 1, titulo: "Revisar tudo", descricao: "", status: "concluida", dataLimite: null });
  assert.equal((await chamar("PUT", "/api/atividades/999", { titulo: "x" })).status, 404);
  assert.equal((await chamar("PUT", "/api/atividades/1", { status: "pendente" })).status, 422);
});

test("PATCH altera só o enviado; materiaId não é editável", async () => {
  const r = await chamar("PATCH", "/api/atividades/3", { status: "concluida" });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.status, "concluida");
  assert.equal(r.corpo.titulo, "Resumo do modelo OSI");
  assert.equal((await chamar("PATCH", "/api/atividades/3", { materiaId: 1 })).status, 422);
  assert.equal((await chamar("PATCH", "/api/atividades/3", { dataLimite: "31/12/2026" })).status, 422);
});

test("DELETE remove (204), depois 404", async () => {
  assert.equal((await chamar("DELETE", "/api/atividades/2")).status, 204);
  assert.equal((await chamar("GET", "/api/atividades/2")).status, 404);
  assert.equal((await chamar("DELETE", "/api/atividades/2")).status, 404);
});

test("excluir a matéria apaga as atividades dela (cascata)", async () => {
  assert.equal((await chamar("GET", "/api/atividades?materiaId=1")).corpo.length, 1);
  assert.equal((await chamar("DELETE", "/api/materias/1")).status, 204);
  assert.equal((await chamar("GET", "/api/atividades?materiaId=1")).corpo.length, 0);
  assert.equal((await chamar("GET", "/api/atividades/1")).status, 404);
});

test("banco recusa dados inválidos mesmo sem a validação da API (restrições CHECK/FK)", () => {
  const db = obter();
  assert.throws(() => db.prepare("INSERT INTO atividades (materia_id, titulo, status) VALUES (2, 'x', 'feito')").run(), /CHECK/);
  assert.throws(() => db.prepare("INSERT INTO atividades (materia_id, titulo) VALUES (999, 'x')").run(), /FOREIGN KEY/);
});

test("falha do banco vira 503 no formato padrão e a API se recupera ao reabrir", async () => {
  obter().close(); // simula banco indisponível (conexão quebrada)
  const r = await chamar("GET", "/api/materias");
  assert.equal(r.status, 503);
  assert.equal(r.corpo.erro.codigo, "BANCO_INDISPONIVEL");
  assert.ok(!JSON.stringify(r.corpo).toLowerCase().includes("sqlite"), "não vaza detalhes internos");
  fechar(); // descarta a conexão quebrada; a próxima chamada reabre o arquivo
  assert.equal((await chamar("GET", "/api/materias")).status, 200);
});
