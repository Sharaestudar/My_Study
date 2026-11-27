// Prova que os dados sobrevivem a reinicializações: sobe o servidor de verdade,
// grava, derruba o processo, sobe de novo e confere.
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const dbTemp = path.join(os.tmpdir(), `mystudy-persist-${process.pid}.db`);
const porta = 41000 + (process.pid % 1000);
const base = `http://localhost:${porta}`;
const raiz = path.join(__dirname, "..");

after(() => { for (const s of ["", "-journal"]) fs.rmSync(dbTemp + s, { force: true }); });

function subir() {
  return new Promise((ok, falha) => {
    const filho = spawn(process.execPath, ["--no-warnings", "server/server.js"], {
      cwd: raiz, env: { ...process.env, PORT: String(porta), DB_FILE: dbTemp, LATENCIA_MS: "0" },
    });
    const limite = setTimeout(() => falha(new Error("servidor não subiu")), 8000);
    filho.stdout.on("data", (d) => { if (String(d).includes("rodando")) { clearTimeout(limite); ok(filho); } });
    filho.on("exit", (codigo) => { clearTimeout(limite); if (codigo) falha(new Error("servidor saiu com código " + codigo)); });
  });
}
const derrubar = (filho) => new Promise((ok) => { filho.on("exit", ok); filho.kill(); });
const json = (r) => r.json();
const post = (url, corpo) => fetch(base + url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });

test("dados gravados continuam lá depois de reiniciar o servidor", async () => {
  let servidor = await subir();
  const materia = await json(await post("/api/materias", { nome: "Sistemas Operacionais", topico: "Prova" }));
  const atividade = await json(await post(`/api/materias/${materia.id}/atividades`, { titulo: "Estudar escalonamento", dataLimite: "2026-12-20" }));
  await fetch(`${base}/api/atividades/${atividade.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "concluida" }) });
  await derrubar(servidor);

  servidor = await subir(); // reinício
  try {
    const m = await json(await fetch(`${base}/api/materias/${materia.id}`));
    assert.equal(m.nome, "Sistemas Operacionais");
    const a = await json(await fetch(`${base}/api/atividades/${atividade.id}`));
    assert.deepEqual(a, { id: atividade.id, materiaId: materia.id, titulo: "Estudar escalonamento", descricao: "", status: "concluida", dataLimite: "2026-12-20" });
    // os dados de exemplo não são recarregados a cada início (só quando o banco é criado)
    const todas = await json(await fetch(`${base}/api/materias`));
    assert.equal(todas.length, 3);
  } finally {
    await derrubar(servidor);
  }
});

test("servidor recusa iniciar com mensagem clara se o banco não pode ser aberto", async () => {
  // um arquivo comum no lugar de pasta: o banco não pode ser criado dentro dele
  const arquivoComum = path.join(os.tmpdir(), `mystudy-arquivo-${process.pid}.txt`);
  fs.writeFileSync(arquivoComum, "x");
  after(() => fs.rmSync(arquivoComum, { force: true }));
  const saida = await new Promise((ok) => {
    const filho = spawn(process.execPath, ["--no-warnings", "server/server.js"], {
      cwd: raiz, env: { ...process.env, PORT: String(porta + 1), DB_FILE: path.join(arquivoComum, "x.db") },
    });
    let texto = "";
    filho.stderr.on("data", (d) => (texto += d));
    filho.on("exit", (codigo) => ok({ codigo, texto }));
  });
  assert.notEqual(saida.codigo, 0);
  assert.match(saida.texto, /Não foi possível abrir o banco de dados/);
});
