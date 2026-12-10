// Validação das entradas de /api/atividades.
const ApiError = require("../utils/ApiError");

const LIMITES = { titulo: 120, descricao: 500 };
const STATUS = ["pendente", "concluida"];
const CAMPOS = ["titulo", "descricao", "status", "dataLimite", "horario"];

const dataValida = (texto) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
};

const horarioValido = (texto) => /^([01]\d|2[0-3]):[0-5]\d$/.test(texto);

function validarCampos(corpo, { parcial }) {
  if (corpo === null || typeof corpo !== "object" || Array.isArray(corpo)) {
    throw ApiError.badRequest("O corpo da requisição deve ser um objeto JSON.");
  }
  const detalhes = [];
  const dados = {};

  for (const campo of CAMPOS) {
    const valor = corpo[campo];
    if (valor === undefined) {
      if (!parcial && campo === "titulo") detalhes.push({ campo, mensagem: "O campo é obrigatório." });
      continue;
    }
    if ((campo === "dataLimite" || campo === "horario") && valor === null) {
      dados[campo] = null;
      continue;
    }
    if (typeof valor !== "string") { detalhes.push({ campo, mensagem: "Deve ser um texto." }); continue; }

    const limpo = valor.trim();
    if (campo === "titulo" && limpo === "") detalhes.push({ campo, mensagem: "O campo não pode ficar vazio." });
    else if (LIMITES[campo] && limpo.length > LIMITES[campo]) detalhes.push({ campo, mensagem: `Deve ter no máximo ${LIMITES[campo]} caracteres.` });
    else if (campo === "status" && !STATUS.includes(limpo)) detalhes.push({ campo, mensagem: `Deve ser um destes valores: ${STATUS.join(", ")}.` });
    else if (campo === "dataLimite" && !dataValida(limpo)) detalhes.push({ campo, mensagem: "Use uma data válida no formato AAAA-MM-DD." });
    else if (campo === "horario" && !horarioValido(limpo)) detalhes.push({ campo, mensagem: "Use um horário válido no formato HH:MM." });
    else dados[campo] = limpo;
  }

  if (parcial && detalhes.length === 0 && Object.keys(dados).length === 0) {
    detalhes.push({ campo: "corpo", mensagem: `Informe ao menos um campo: ${CAMPOS.join(", ")}.` });
  }
  if (detalhes.length) throw ApiError.validacao(detalhes);
  return dados;
}

// POST e PUT: objeto completo (título obrigatório; omitidos viram valor padrão).
const validarCompleta = (req, _res, next) => {
  const d = validarCampos(req.body, { parcial: false });
  req.dados = {
    titulo: d.titulo,
    descricao: d.descricao ?? "",
    status: d.status ?? "pendente",
    dataLimite: d.dataLimite ?? null,
    horario: d.horario ?? null,
  };
  next();
};

// PATCH: apenas os campos enviados.
const validarParcial = (req, _res, next) => {
  req.dados = validarCampos(req.body, { parcial: true });
  next();
};

// Filtros de GET /api/atividades?status=&materiaId=
const validarFiltros = (req, _res, next) => {
  const { status, materiaId } = req.query;
  if (status !== undefined && !STATUS.includes(status)) {
    throw ApiError.badRequest(`O filtro status deve ser: ${STATUS.join(" ou ")}.`);
  }
  if (materiaId !== undefined && !/^[1-9]\d*$/.test(materiaId)) {
    throw ApiError.badRequest("O filtro materiaId deve ser um número inteiro positivo.");
  }
  req.filtros = { status, materiaId: materiaId === undefined ? undefined : Number(materiaId) };
  next();
};

module.exports = { validarCompleta, validarParcial, validarFiltros };
