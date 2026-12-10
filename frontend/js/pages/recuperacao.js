// Página de Recuperação de Senha (recuperacao.html).
import { recuperarSenhaUsuario } from "../services/authService.js";
import { mostrarMensagem } from "../ui/estado.js";

export function iniciarRecuperacao() {
  const form = document.querySelector("#form-recuperacao");
  if (!form) return;

  const msg = document.querySelector("#msg-recuperacao");
  const botao = form.querySelector("button[type=submit]");

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const email = document.querySelector("#email").value.trim();
    const novaSenha = document.querySelector("#nova-senha").value;
    const confirmar = document.querySelector("#confirmar-nova-senha").value;

    if (!email || !email.includes("@")) {
      mostrarMensagem(msg, "Informe um e-mail cadastrado válido.");
      return;
    }
    if (novaSenha.length < 8) {
      mostrarMensagem(msg, "A nova senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (novaSenha !== confirmar) {
      mostrarMensagem(msg, "As senhas não coincidem.");
      return;
    }

    botao.disabled = true;
    botao.textContent = "Redefinindo...";

    try {
      const resp = await recuperarSenhaUsuario({ email, novaSenha });
      mostrarMensagem(msg, resp.mensagem, "ok");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    } catch (erro) {
      mostrarMensagem(msg, erro.message, "erro");
      botao.disabled = false;
      botao.textContent = "Redefinir senha";
    }
  });
}
