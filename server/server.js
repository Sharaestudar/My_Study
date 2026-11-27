// Inicia o servidor: node server/server.js  ->  http://localhost:3000
const { obter, fechar } = require("./database/connection");

// Falha cedo, com mensagem clara, se o banco não puder ser aberto.
try {
  obter();
} catch (erro) {
  console.error("Não foi possível abrir o banco de dados:", erro.message);
  process.exit(1);
}

const app = require("./app");
const PORT = process.env.PORT || 3000;
const servidor = app.listen(PORT, () => console.log(`My Study rodando em http://localhost:${PORT}`));

function encerrar() {
  servidor.close(() => { fechar(); process.exit(0); });
}
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
