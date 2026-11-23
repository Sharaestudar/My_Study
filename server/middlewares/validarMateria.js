// Validação das entradas de /api/materias.
const ApiError = require("../utils/ApiError");

const LIMITES = { nome: 100, topico: 50, descricao: 500 };
const CAMPOS = Object.keys(LIMITES);

function validarCampos(corpo, { parcial }) {
  const detalhes = [];
  const dados = {};

  if (corpo === null || typeof corpo !== "object" || Array.isArray(corpo)) {
    throw ApiError.badRequest("O corpo da requisição deve ser um objeto JSON.");
  }

  for (const campo of CAMPOS) {
    const valor = corpo[campo];
    const ausente = valor === undefined;

    if (ausente) {
      if (!parcial && campo === "nome") detalhes.push({ campo, mensagem: "O campo é obrigatório." });
      continue;
    }
    if (typeof valor !== "string") {
      detalhes.push({ campo, mensagem: "Deve ser um texto." });
      continue;
    }
    const limpo = valor.trim();
    if (campo === "nome" && limpo === "") {
      detalhes.push({ campo, mensagem: "O campo não pode ficar vazio." });
    } else if (limpo.length > LIMITES[campo]) {
      detalhes.push({ campo, mensagem: `Deve ter no máximo ${LIMITES[campo]} caracteres.` });
    } else {
      dados[campo] = limpo;
    }
  }

  if (parcial && detalhes.length === 0 && Object.keys(dados).length === 0) {
    detalhes.push({ campo: "corpo", mensagem: `Informe ao menos um campo: ${CAMPOS.join(", ")}.` });
  }
  if (detalhes.length) throw ApiError.validacao(detalhes);
  return dados;
}

// POST e PUT: objeto completo (nome obrigatório; demais campos viram "" se omitidos).
const validarCompleta = (req, _res, next) => {
  const dados = validarCampos(req.body, { parcial: false });
  req.dados = { nome: dados.nome, topico: dados.topico ?? "", descricao: dados.descricao ?? "" };
  next();
};

// PATCH: apenas os campos enviados.
const validarParcial = (req, _res, next) => {
  req.dados = validarCampos(req.body, { parcial: true });
  next();
};

// :id deve ser um inteiro positivo.
const validarId = (req, _res, next) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    throw ApiError.badRequest("O id deve ser um número inteiro positivo.");
  }
  req.id = Number(req.params.id);
  next();
};

module.exports = { validarCompleta, validarParcial, validarId };
