// Helpers de interface para estados de carregamento, sucesso e erro.
export function mostrarCarregando(container, texto = "Carregando...") {
  container.innerHTML = `<div class="card-panel" role="status" aria-live="polite"><p>⏳ ${texto}</p></div>`;
}

export function mostrarErro(container, mensagem, aoTentarNovamente) {
  container.innerHTML = `
    <div class="card-panel" role="alert">
      <h3 style="color:#ef4444">Ops! Algo deu errado</h3>
      <p>${mensagem}</p>
      ${aoTentarNovamente ? '<button type="button" class="btn-primary" id="btn-tentar" style="width:auto;padding:.5rem 1rem">Tentar novamente</button>' : ""}
    </div>`;
  if (aoTentarNovamente) container.querySelector("#btn-tentar").addEventListener("click", aoTentarNovamente);
}

export function mostrarMensagem(elemento, texto, tipo = "erro") {
  elemento.textContent = texto;
  elemento.style.color = tipo === "erro" ? "#ef4444" : "#22c55e";
}

export function escapar(texto) {
  const d = document.createElement("div");
  d.textContent = texto ?? "";
  // innerHTML não escapa aspas; necessário porque o texto também entra em atributos (value="...").
  return d.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
