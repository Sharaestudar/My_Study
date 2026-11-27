// Página Gerar Roteiro: escolhe uma matéria do banco e cria uma atividade com data limite.
import { listarMaterias } from "../services/materiasService.js";
import { criarAtividade } from "../services/atividadesService.js";
import { mostrarMensagem } from "../ui/estado.js";

export async function iniciarGerarRoteiro() {
  const form = document.querySelector('form[action="cronograma.html"]');
  const select = form?.querySelector("#materia");
  if (!form || !select) return;

  const msg = document.createElement("p");
  msg.setAttribute("role", "status");
  msg.setAttribute("aria-live", "polite");
  form.querySelector("div:last-of-type").before(msg);

  // Preenche o seletor com as matérias cadastradas (banco de dados)
  try {
    const materias = await listarMaterias();
    select.innerHTML = '<option value="">Selecione uma matéria cadastrada...</option>' +
      materias.map((m) => `<option value="${m.id}">${m.nome.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</option>`).join("");
    if (materias.length === 0) mostrarMensagem(msg, "Nenhuma matéria cadastrada. Cadastre uma na Grade primeiro.");
  } catch (erro) {
    mostrarMensagem(msg, erro.message);
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botao = form.querySelector("button[type=submit]");
    const dados = Object.fromEntries(new FormData(form));
    const nomeMateria = select.selectedOptions[0].textContent;

    botao.disabled = true;
    mostrarMensagem(msg, "Criando roteiro...", "ok");
    try {
      await criarAtividade(Number(dados.materia), {
        titulo: `Estudar ${nomeMateria}`,
        descricao: `Urgência: ${dados.urgencia}. Encerra às ${dados.horario}.`,
        dataLimite: dados.data_limite,
      });
      mostrarMensagem(msg, "Roteiro criado!", "ok");
      setTimeout(() => (window.location.href = "cronograma.html"), 600);
    } catch (erro) {
      mostrarMensagem(msg, erro.message);
      botao.disabled = false;
    }
  });
}
