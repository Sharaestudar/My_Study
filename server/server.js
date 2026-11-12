// Servidor simulado (mock) do My Study — sem dependências externas.
// Serve os arquivos estáticos e a API REST em /api/materias.
// Uso: node server/server.js  ->  http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, "..");
const DB_FILE = path.join(__dirname, "db.json");
const LATENCIA_MS = 800; // simula tempo de rede para exibir o "carregando"

const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json",
  ".png": "image/png", ".md": "text/plain; charset=utf-8",
};

const lerDb = () => JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
const gravarDb = (db) => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

function json(res, status, corpo) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(corpo));
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    let dados = "";
    req.on("data", (c) => (dados += c));
    req.on("end", () => { try { resolve(JSON.parse(dados || "{}")); } catch (e) { reject(e); } });
  });
}

async function api(req, res, url) {
  await new Promise((r) => setTimeout(r, LATENCIA_MS));

  // Permite demonstrar o tratamento de erro: cabeçalho X-Simular-Erro: 1
  if (req.headers["x-simular-erro"] === "1") {
    return json(res, 500, { erro: "Erro interno simulado pelo servidor." });
  }

  if (url.pathname === "/api/materias" && req.method === "GET") {
    return json(res, 200, lerDb().materias);
  }

  if (url.pathname === "/api/materias" && req.method === "POST") {
    let corpo;
    try { corpo = await lerCorpo(req); } catch { return json(res, 400, { erro: "JSON inválido." }); }
    if (!corpo.nome || !String(corpo.nome).trim()) {
      return json(res, 400, { erro: "O nome da matéria é obrigatório." });
    }
    const db = lerDb();
    const nova = {
      id: db.materias.reduce((m, x) => Math.max(m, x.id), 0) + 1,
      nome: String(corpo.nome).trim(),
      topico: corpo.topico || "",
      descricao: corpo.descricao || "",
    };
    db.materias.push(nova);
    gravarDb(db);
    return json(res, 201, nova);
  }

  json(res, 404, { erro: "Rota não encontrada." });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith("/api/")) return api(req, res, url);

  const arquivo = path.normalize(path.join(ROOT, url.pathname === "/" ? "index.html" : url.pathname));
  if (!arquivo.startsWith(ROOT) || arquivo.startsWith(__dirname)) { res.writeHead(403); return res.end("Proibido"); }
  fs.readFile(arquivo, (err, conteudo) => {
    if (err) { res.writeHead(404); return res.end("Não encontrado"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(arquivo)] || "application/octet-stream" });
    res.end(conteudo);
  });
}).listen(PORT, () => console.log(`My Study rodando em http://localhost:${PORT}`));
