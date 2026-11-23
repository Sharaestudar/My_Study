// Aplicação Express: monta middlewares, API REST e arquivos estáticos do front-end.
const path = require("path");
const express = require("express");
const materiasRoutes = require("./routes/materiasRoutes");
const { latencia, erroSimulado } = require("./middlewares/simulacao");
const { rotaNaoEncontrada, tratadorDeErros } = require("./middlewares/erros");

const RAIZ = path.join(__dirname, "..");
const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));

// ---- API REST ----
app.use("/api", latencia, erroSimulado);
app.get("/api", (_req, res) =>
  res.json({ nome: "My Study API", versao: "1.0", recursos: { materias: "/api/materias" } })
);
app.use("/api/materias", materiasRoutes);
app.use("/api", rotaNaoEncontrada);

// ---- Front-end (HTML/CSS/JS), sem expor o código do servidor ----
const bloqueados = /^\/(server|node_modules|test|package(-lock)?\.json)(\/|$)/;
app.use((req, res, next) => (bloqueados.test(req.path) ? res.status(404).send("Não encontrado") : next()));
app.use(express.static(RAIZ, { index: "index.html", dotfiles: "ignore" }));

app.use(tratadorDeErros);

module.exports = app;
