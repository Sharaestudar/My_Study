// Página Cronograma: mostra as atividades (do banco) nos dias da semana, pela data limite.
import { listarMaterias } from "../services/materiasService.js";
import { listarAtividades } from "../services/atividadesService.js";
import { escapar } from "../ui/estado.js";

const DIA_MS = 24 * 60 * 60 * 1000;
const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

// "2026-12-05" -> Date local (sem deslocamento de fuso)
const lerData = (iso) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d); };
const chave = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const br = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

// Segunda-feira da semana de uma data
function segundaDa(data) {
  const d = new Date(data);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export async function iniciarCronograma() {
  const grade = document.querySelector(".agenda-semanal-grid");
  if (!grade) return;

  const secao = grade.closest("section");
  const colunas = [...grade.querySelectorAll(".dia-coluna")];
  const nomes = colunas.map((c) => c.querySelector("h4").textContent);

  // Barra de navegação entre semanas + área para atividades sem data
  const barra = document.createElement("div");
  barra.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-top:.5rem;flex-wrap:wrap";
  barra.innerHTML = `
    <button type="button" id="semana-anterior" class="link-inline" style="background:none;border:none">← Semana anterior</button>
    <strong id="titulo-semana"></strong>
    <button type="button" id="semana-seguinte" class="link-inline" style="background:none;border:none">Próxima semana →</button>`;
  secao.insertBefore(barra, grade);

  const semData = document.createElement("section");
  semData.className = "card-panel";
  semData.style.marginTop = "1rem";
  secao.after(semData);

  const msg = document.createElement("p");
  msg.setAttribute("role", "status");
  msg.textContent = "Carregando agenda...";
  secao.insertBefore(msg, grade);

  let materias = [];
  let atividades = [];
  let inicio = segundaDa(hoje());

  const nomeMateria = (id) => materias.find((m) => m.id === id)?.nome ?? "Matéria";
  const itemHtml = (a) => `
    <div style="margin-top:.5rem;padding:.4rem .5rem;border-radius:6px;background:var(--bg-dark);font-size:.85rem;${a.status === "concluida" ? "opacity:.6;text-decoration:line-through" : ""}">
      <strong>${escapar(a.titulo)}</strong><br><small style="color:var(--text-secondary)">${escapar(nomeMateria(a.materiaId))}</small>
    </div>`;

  function desenhar() {
    const fim = new Date(inicio.getTime() + 6 * DIA_MS);
    document.querySelector("#titulo-semana").textContent = `${br(inicio)} a ${br(fim)}`;
    const hojeChave = chave(hoje());

    colunas.forEach((coluna, i) => {
      const dia = new Date(inicio.getTime() + i * DIA_MS);
      const k = chave(dia);
      const doDia = atividades.filter((a) => a.dataLimite === k);
      coluna.style.borderColor = k === hojeChave ? "var(--accent-purple)" : "";
      coluna.innerHTML = `<h4>${nomes[i]} <small style="color:var(--text-secondary)">${br(dia)}</small></h4>${doDia.map(itemHtml).join("")}`;
    });

    const sem = atividades.filter((a) => !a.dataLimite);
    semData.innerHTML = `<h3>Sem data limite</h3>${sem.map(itemHtml).join("") || '<p style="color:var(--text-secondary)">Nenhuma atividade sem data.</p>'}`;
  }

  document.querySelector("#semana-anterior").addEventListener("click", () => { inicio = new Date(inicio.getTime() - 7 * DIA_MS); desenhar(); });
  document.querySelector("#semana-seguinte").addEventListener("click", () => { inicio = new Date(inicio.getTime() + 7 * DIA_MS); desenhar(); });

  try {
    [materias, atividades] = await Promise.all([listarMaterias(), listarAtividades()]);
    msg.remove();
    desenhar();
  } catch (erro) {
    msg.textContent = erro.message;
    msg.style.color = "#ef4444";
  }
}
