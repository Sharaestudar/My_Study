// Página Grade: CONSULTA assíncrona de matérias + filtro em tempo real.
import { listarMaterias } from "../services/materiasService.js";
import { mostrarCarregando, mostrarErro, escapar } from "../ui/estado.js";

let materias = [];

function renderizar(container, lista) {
  if (lista.length === 0) {
    container.innerHTML = `<div class="card-panel"><h3>Minhas Matérias</h3><p>Nenhuma matéria encontrada.</p></div>`;
    return;
  }
  container.innerHTML = "";
  lista.forEach((item) => {
    const card = document.createElement("div");
    card.className = "card-panel";
    card.style.marginTop = "1rem";
    card.innerHTML = `
      <h3>${escapar(item.nome)}</h3>
      <p><strong>Tópico:</strong> ${escapar(item.topico) || "Geral"}</p>
      <p>${escapar(item.descricao) || "Sem descrição."}</p>`;
    container.appendChild(card);
  });
}

async function carregar(container) {
  mostrarCarregando(container, "Carregando matérias...");      // estado de carregamento
  try {
    materias = await listarMaterias();                          // await da Promise (fetch)
    renderizar(container, materias);                            // sucesso
  } catch (erro) {
    mostrarErro(container, erro.message, () => carregar(container)); // erro + retry
  }
}

export function iniciarGrade() {
  const container = document.querySelector("#lista-materias");
  if (!container) return;

  carregar(container);

  const busca = document.querySelector("#campo-busca");
  busca?.addEventListener("input", () => {
    const termo = busca.value.toLowerCase();
    renderizar(container, materias.filter((m) => m.nome.toLowerCase().includes(termo)));
  });
}
