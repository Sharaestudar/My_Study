// Página de Cadastro (cadastro.html): valida campos, registra na API e inicia sessão.
import { registrarUsuario } from "../services/authService.js";
import { salvarSessao } from "../ui/sessao.js";
import { mostrarMensagem } from "../ui/estado.js";

export function iniciarCadastro() {
  const form = document.querySelector("#form-cadastro");
  if (!form) return;

  const msg = document.querySelector("#msg-erro");
  const botao = form.querySelector("button[type=submit]");

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const nome = document.querySelector("#nome").value.trim();
    const email = document.querySelector("#email").value.trim();
    const senha = document.querySelector("#senha").value;
    const confirmar = document.querySelector("#confirmar-senha").value;

    if (nome.length < 2) {
      mostrarMensagem(msg, "Informe seu nome completo (mínimo 2 caracteres).");
      return;
    }
    if (!email || !email.includes("@")) {
      mostrarMensagem(msg, "Informe um endereço de e-mail válido.");
      return;
    }
    if (senha.length < 8) {
      mostrarMensagem(msg, "A senha deve ter pelo menos 8 caracteres!");
      return;
    }
    if (senha !== confirmar) {
      mostrarMensagem(msg, "As senhas não coincidem! Tente novamente.");
      return;
    }

    botao.disabled = true;
    botao.textContent = "Cadastrando...";
    mostrarMensagem(msg, "Criando sua conta...", "ok");

    try {
      const sessao = await registrarUsuario({ nome, email, senha });
      salvarSessao(sessao);
      mostrarMensagem(msg, "Conta criada com sucesso! Redirecionando...", "ok");
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 600);
    } catch (erro) {
      mostrarMensagem(msg, erro.message, "erro");
      botao.disabled = false;
      botao.textContent = "Finalizar";
    }
  });
}
