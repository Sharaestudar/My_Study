// Página de Login (index.html): autentica via API e salva sessão no navegador.
import { loginUsuario } from "../services/authService.js";
import { salvarSessao } from "../ui/sessao.js";
import { mostrarMensagem } from "../ui/estado.js";

export function iniciarLogin() {
  const form = document.querySelector("#form-login");
  if (!form) return;

  const msg = document.querySelector("#msg-erro");
  const botao = form.querySelector("button[type=submit]");

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const email = document.querySelector("#email").value.trim();
    const senha = document.querySelector("#senha").value;

    if (!email || !senha) {
      mostrarMensagem(msg, "Preencha e-mail e senha para entrar.");
      return;
    }

    botao.disabled = true;
    botao.textContent = "Entrando...";
    mostrarMensagem(msg, "Validando credenciais...", "ok");

    try {
      const sessao = await loginUsuario({ email, senha });
      salvarSessao(sessao);
      mostrarMensagem(msg, "Login realizado! Redirecionando...", "ok");
      window.location.href = "dashboard.html";
    } catch (erro) {
      mostrarMensagem(msg, erro.message, "erro");
      botao.disabled = false;
      botao.textContent = "Entrar";
    }
  });
}
