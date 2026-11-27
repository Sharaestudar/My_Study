// Página Dashboard: resumo calculado a partir das atividades e matérias do banco.
import { listarMaterias } from "../services/materiasService.js";
import { listarAtividades } from "../services/atividadesService.js";
import { escapar } from "../ui/estado.js";

const chave = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const br = (iso) => iso.split("-").reverse().join("/");

export async function iniciarDashboard() {
  const grade = document.querySelector(".dashboard-cards-grid");
  if (!grade) return;

  const [cardMeta, cardAtraso] = grade.querySelectorAll(".card-panel");
  const textoMeta = cardMeta.querySelector("p");
  const barra = cardMeta.querySelector(".progress-fill");
  const numero = cardAtraso.querySelector(".stat-number");
  const botao = cardAtraso.querySelector("button");

  // Card novo: progresso por matéria
  const cardProgresso = document.createElement("section");
  cardProgresso.className = "card-panel";
  cardProgresso.innerHTML = "<h3>Progresso por Matéria</h3><p>Carregando...</p>";
  grade.appendChild(cardProgresso);

  let materias, atividades;
  try {
    [materias, atividades] = await Promise.all([listarMaterias(), listarAtividades()]);
  } catch (erro) {
    textoMeta.textContent = erro.message;
    textoMeta.style.color = "#ef4444";
    cardProgresso.innerHTML = "<h3>Progresso por Matéria</h3><p>Não foi possível carregar os dados.</p>";
    return;
  }

  const hoje = chave(new Date());
  const nomeMateria = (id) => materias.find((m) => m.id === id)?.nome ?? "Matéria";

  // Meta diária: atividades com prazo hoje
  const deHoje = atividades.filter((a) => a.dataLimite === hoje);
  const feitasHoje = deHoje.filter((a) => a.status === "concluida").length;
  textoMeta.innerHTML = deHoje.length
    ? `Você completou <strong>${feitasHoje} de ${deHoje.length}</strong> atividades com prazo hoje.`
    : "Nenhuma atividade com prazo para hoje.";
  barra.style.width = deHoje.length ? `${Math.round((feitasHoje / deHoje.length) * 100)}%` : "0%";

  // Pendências atrasadas: não concluídas com data limite anterior a hoje
  const atrasadas = atividades.filter((a) => a.status === "pendente" && a.dataLimite && a.dataLimite < hoje);
  numero.textContent = atrasadas.length;

  const lista = document.createElement("ul");
  lista.hidden = true;
  lista.style.cssText = "list-style:none;margin-top:.8rem;text-align:left";
  lista.innerHTML = atrasadas.map((a) =>
    `<li style="margin-top:.4rem"><strong>${escapar(a.titulo)}</strong> <small style="color:var(--text-secondary)">· ${escapar(nomeMateria(a.materiaId))} · venceu em ${br(a.dataLimite)}</small></li>`
  ).join("") || '<li style="color:var(--text-secondary)">Nenhuma pendência atrasada. 🎉</li>';
  cardAtraso.appendChild(lista);
  botao.addEventListener("click", () => {
    lista.hidden = !lista.hidden;
    botao.textContent = lista.hidden ? "Visualizar Pendências" : "Ocultar Pendências";
  });

  // Progresso por matéria: concluídas / total
  cardProgresso.innerHTML = "<h3>Progresso por Matéria</h3>" + (materias.map((m) => {
    const todas = atividades.filter((a) => a.materiaId === m.id);
    const feitas = todas.filter((a) => a.status === "concluida").length;
    const pct = todas.length ? Math.round((feitas / todas.length) * 100) : 0;
    return `<p style="margin-top:.6rem">${escapar(m.nome)} <small style="color:var(--text-secondary)">· ${feitas}/${todas.length}</small></p>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>`;
  }).join("") || "<p>Nenhuma matéria cadastrada.</p>");
}
