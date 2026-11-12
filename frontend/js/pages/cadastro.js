// Validação do formulário de cadastro de usuário (Etapa 04).
import { mostrarMensagem } from "../ui/estado.js";

export function iniciarCadastro() {
  const form = document.querySelector("#form-cadastro");
  if (!form) return;

  form.addEventListener("submit", (evento) => {
    const senha = document.querySelector("#senha").value;
    const confirmar = document.querySelector("#confirmar-senha").value;
    const msg = document.querySelector("#msg-erro");

    if (senha !== confirmar) {
      evento.preventDefault();
      mostrarMensagem(msg, "As senhas não coincidem! Tente novamente.");
    } else if (senha.length < 6) {
      evento.preventDefault();
      mostrarMensagem(msg, "A senha deve ter pelo menos 6 caracteres!");
    }
  });
}
