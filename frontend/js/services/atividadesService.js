// Serviço de atividades: cada atividade pertence a uma matéria (1:N).
import { requisicao } from "./api.js";

export const listarAtividades = () => requisicao("/atividades");

export const criarAtividade = (materiaId, atividade) =>
  requisicao(`/materias/${materiaId}/atividades`, { metodo: "POST", corpo: atividade });

export const atualizarAtividade = (id, campos) =>
  requisicao(`/atividades/${id}`, { metodo: "PATCH", corpo: campos });

export const removerDaAgenda = (id) =>
  requisicao(`/atividades/${id}`, { metodo: "PATCH", corpo: { dataLimite: null, horario: null } });

export const excluirAtividade = (id) =>
  requisicao(`/atividades/${id}`, { metodo: "DELETE" });
