// Inicia o servidor: node server/server.js  ->  http://localhost:3000
const app = require("./app");

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`My Study rodando em http://localhost:${PORT}`));
