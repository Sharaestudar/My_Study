// Serviço de matérias: camada que conhece os endpoints da API.
import { requisicao } from "./api.js";

// Permite demonstrar erros adicionando ?erro=1 na URL da página.
function cabecalhoDeSimulacao() {
  return new URLSearchParams(location.search).get("erro") === "1" ? { "X-Simular-Erro": "1" } : {};
}

export const listarMaterias = () =>
  requisicao("/materias", { headers: cabecalhoDeSimulacao() });

export const criarMateria = (materia) =>
  requisicao("/materias", { metodo: "POST", corpo: materia, headers: cabecalhoDeSimulacao() });

export const atualizarMateria = (id, campos) =>
  requisicao(`/materias/${id}`, { metodo: "PATCH", corpo: campos });

export const excluirMateria = (id) =>
  requisicao(`/materias/${id}`, { metodo: "DELETE" });
