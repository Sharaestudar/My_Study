// Testes de cadastro, login, isolamento de dados por usuário, conflito de horário e remoção da agenda.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const dbTemp = path.join(os.tmpdir(), `mystudy-auth-${process.pid}.db`);
process.env.DB_FILE = dbTemp;
process.env.LATENCIA_MS = "0";

const app = require("../server/app");
const { fechar } = require("../server/database/connection");
let servidor, base;

before(() => new Promise((ok) => { servidor = app.listen(0, () => { base = `http://localhost:${servidor.address().port}`; ok(); }); }));
after(() => { servidor.close(); fechar(); fs.rmSync(dbTemp, { force: true }); });

const chamar = async (metodo, url, corpo, token) => {
  const headers = {};
  if (corpo !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(base + url, {
    method: metodo,
    headers,
    body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  return { status: r.status, headers: r.headers, corpo: texto ? JSON.parse(texto) : null };
};

let tokenAna;

test("POST /api/auth/register cria usuário (201) e impede e-mail duplicado (409)", async () => {
  const r = await chamar("POST", "/api/auth/register", {
    nome: "Ana Shara",
    email: "shara@pucgo.edu.br",
    senha: "minhasenha123",
  });
  assert.equal(r.status, 201);
  assert.equal(r.corpo.usuario.nome, "Ana Shara");
  assert.equal(r.corpo.usuario.email, "shara@pucgo.edu.br");
  assert.ok(r.corpo.token);
  tokenAna = r.corpo.token;

  const dup = await chamar("POST", "/api/auth/register", {
    nome: "Outra Pessoa",
    email: "SHARA@pucgo.edu.br",
    senha: "outrasenha123",
  });
  assert.equal(dup.status, 409);
  assert.equal(dup.corpo.erro.codigo, "CONFLITO");
});

test("POST /api/auth/login autentica (200) e recusa senha errada (401)", async () => {
  const ok = await chamar("POST", "/api/auth/login", {
    email: "shara@pucgo.edu.br",
    senha: "minhasenha123",
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.corpo.usuario.nome, "Ana Shara");

  const erro = await chamar("POST", "/api/auth/login", {
    email: "shara@pucgo.edu.br",
    senha: "senha-errada",
  });
  assert.equal(erro.status, 401);
  assert.equal(erro.corpo.erro.codigo, "NAO_AUTORIZADO");
});

test("GET /api/auth/me exige token válido", async () => {
  assert.equal((await chamar("GET", "/api/auth/me")).status, 401);
  const perfil = await chamar("GET", "/api/auth/me", undefined, tokenAna);
  assert.equal(perfil.status, 200);
  assert.equal(perfil.corpo.usuario.email, "shara@pucgo.edu.br");
});

test("isolamento por usuário, trava de conflito de horário (409) e remover da agenda", async () => {
  // Conta nova começa com 0 matérias próprias
  const inicio = await chamar("GET", "/api/materias", undefined, tokenAna);
  assert.equal(inicio.corpo.length, 0);

  const m = await chamar("POST", "/api/materias", { nome: "Criptografia Aplicada", topico: "PKI" }, tokenAna);
  assert.equal(m.status, 201);

  const a1 = await chamar("POST", `/api/materias/${m.corpo.id}/atividades`, {
    titulo: "Estudar certificados X.509",
    dataLimite: "2026-12-18",
    horario: "15:00",
  }, tokenAna);
  assert.equal(a1.status, 201);

  // Conflito no mesmo dia e horário
  const conflito = await chamar("POST", `/api/materias/${m.corpo.id}/atividades`, {
    titulo: "Outra tarefa no mesmo horário",
    dataLimite: "2026-12-18",
    horario: "15:00",
  }, tokenAna);
  assert.equal(conflito.status, 409);

  // Remover da agenda (zera dataLimite e horario sem apagar a atividade)
  const removidaAgenda = await chamar("PATCH", `/api/atividades/${a1.corpo.id}`, {
    dataLimite: null,
    horario: null,
  }, tokenAna);
  assert.equal(removidaAgenda.status, 200);
  assert.equal(removidaAgenda.corpo.dataLimite, null);
  assert.equal(removidaAgenda.corpo.horario, undefined);
});

test("POST /api/auth/recuperar-senha redefine senha e permite login", async () => {
  const rec = await chamar("POST", "/api/auth/recuperar-senha", {
    email: "shara@pucgo.edu.br",
    novaSenha: "novasenha456",
  });
  assert.equal(rec.status, 200);

  const loginNovo = await chamar("POST", "/api/auth/login", {
    email: "shara@pucgo.edu.br",
    senha: "novasenha456",
  });
  assert.equal(loginNovo.status, 200);
});
