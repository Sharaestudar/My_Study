// Página Nova Matéria: ENVIO (POST) assíncrono ao servidor simulado.
import { criarMateria } from "../services/materiasService.js";
import { mostrarMensagem } from "../ui/estado.js";

export function iniciarCadastroMateria() {
  const form = document.querySelector("#form-materia");
  if (!form) return;

  const botao = form.querySelector("button[type=submit]");
  const msg = document.querySelector("#msg-materia");

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const nome = document.querySelector("#nome-materia").value;
    const topico = document.querySelector("#topico").value;
    const descricao = document.querySelector("#descricao").value;

    if (nome.trim() === "") {
      mostrarMensagem(msg, "Preencha o nome da matéria!");
      return;
    }

    botao.disabled = true;                                   // carregamento
    botao.textContent = "Salvando...";
    mostrarMensagem(msg, "Enviando ao servidor...", "ok");

    try {
      await criarMateria({ nome, topico, descricao });
      mostrarMensagem(msg, "Matéria cadastrada com sucesso!", "ok"); // sucesso
      setTimeout(() => (window.location.href = "grade.html"), 800);
    } catch (erro) {
      mostrarMensagem(msg, erro.message);                    // erro
      botao.disabled = false;
      botao.textContent = "Salvar matéria";
    }
  });
}
