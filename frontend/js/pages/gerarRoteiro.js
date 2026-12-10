// Página Gerar Roteiro: escolhe uma matéria do banco e agenda uma atividade com trava anti-conflito.
import { listarMaterias } from "../services/materiasService.js";
import { criarAtividade } from "../services/atividadesService.js";
import { mostrarMensagem } from "../ui/estado.js";

export async function iniciarGerarRoteiro() {
  const form = document.querySelector("#form-roteiro") || document.querySelector('form[action="cronograma.html"]');
  const select = form?.querySelector("#materia");
  if (!form || !select) return;

  const msg = document.createElement("p");
  msg.setAttribute("role", "status");
  msg.setAttribute("aria-live", "polite");
  form.querySelector("div:last-of-type").before(msg);

  try {
    const materias = await listarMaterias();
    select.innerHTML = '<option value="">Selecione uma matéria cadastrada...</option>' +
      materias.map((m) => `<option value="${m.id}">${m.nome.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</option>`).join("");
    if (materias.length === 0) {
      mostrarMensagem(msg, "Nenhuma matéria cadastrada. Cadastre uma na Grade primeiro.");
    }
  } catch (erro) {
    mostrarMensagem(msg, erro.message);
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botao = form.querySelector("button[type=submit]");
    const dados = Object.fromEntries(new FormData(form));

    if (!dados.materia || !dados.data_limite || !dados.horario) {
      mostrarMensagem(msg, "Preencha matéria, data limite e horário.");
      return;
    }

    const nomeMateria = select.selectedOptions[0].textContent;
    const tituloFinal = (dados.titulo || "").trim() || `Estudar ${nomeMateria}`;

    botao.disabled = true;
    mostrarMensagem(msg, "Agendando roteiro...", "ok");
    try {
      await criarAtividade(Number(dados.materia), {
        titulo: tituloFinal,
        descricao: `Urgência: ${dados.urgencia}. Horário: ${dados.horario}.`,
        dataLimite: dados.data_limite,
        horario: dados.horario,
      });
      mostrarMensagem(msg, "Roteiro criado com sucesso!", "ok");
      setTimeout(() => (window.location.href = "cronograma.html"), 600);
    } catch (erro) {
      mostrarMensagem(msg, erro.message, "erro");
      botao.disabled = false;
    }
  });
}
