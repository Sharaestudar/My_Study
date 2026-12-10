// Modal acessível de confirmação para ações críticas (exclusão de matéria, atividade ou item da agenda).
export function confirmarAcao({
  titulo = "Confirmar exclusão",
  mensagem = "Tem certeza que deseja continuar?",
  textoConfirmar = "Excluir",
  textoCancelar = "Cancelar",
} = {}) {
  return new Promise((resolver) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    const box = document.createElement("div");
    box.className = "modal-box";

    const h3 = document.createElement("h3");
    h3.textContent = titulo;

    const p = document.createElement("p");
    p.textContent = mensagem;

    const acoes = document.createElement("div");
    acoes.className = "modal-acoes";

    const btnCancelar = document.createElement("button");
    btnCancelar.type = "button";
    btnCancelar.className = "btn-secondary";
    btnCancelar.textContent = textoCancelar;

    const btnConfirmar = document.createElement("button");
    btnConfirmar.type = "button";
    btnConfirmar.className = "btn-danger";
    btnConfirmar.textContent = textoConfirmar;

    acoes.append(btnCancelar, btnConfirmar);
    box.append(h3, p, acoes);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);

    const fechar = (resultado) => {
      document.removeEventListener("keydown", aoTeclar);
      backdrop.remove();
      resolver(resultado);
    };

    const aoTeclar = (e) => {
      if (e.key === "Escape") fechar(false);
    };

    document.addEventListener("keydown", aoTeclar);
    btnCancelar.addEventListener("click", () => fechar(false));
    btnConfirmar.addEventListener("click", () => fechar(true));
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) fechar(false);
    });

    btnConfirmar.focus();
  });
}
