// Página Cronograma: exibe, conclui, reagenda, remove da agenda e exclui atividades.
import { listarMaterias } from "../services/materiasService.js";
import {
  listarAtividades,
  atualizarAtividade,
  removerDaAgenda,
  excluirAtividade,
} from "../services/atividadesService.js";
import { escapar, mostrarMensagem } from "../ui/estado.js";
import { confirmarAcao } from "../ui/modalConfirmacao.js";

const DIA_MS = 24 * 60 * 60 * 1000;
const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const chave = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const br = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

function segundaDa(data) {
  const d = new Date(data);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export async function iniciarCronograma() {
  const grade = document.querySelector(".agenda-semanal-grid");
  if (!grade) return;

  const msgGlobal = document.querySelector("#msg-cronograma");
  const secao = grade.closest("section");
  const colunas = [...grade.querySelectorAll(".dia-coluna")];
  const nomes = colunas.map((c) => c.querySelector("h4").textContent);

  const barra = document.createElement("div");
  barra.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-top:.5rem;flex-wrap:wrap";
  barra.innerHTML = `
    <button type="button" id="semana-anterior" class="link-inline">← Semana anterior</button>
    <strong id="titulo-semana"></strong>
    <button type="button" id="semana-seguinte" class="link-inline">Próxima semana →</button>`;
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

  const itemAgendaHtml = (a) => {
    const feita = a.status === "concluida";
    const atrasada = !feita && a.dataLimite && a.dataLimite < chave(hoje());
    return `
      <div class="agenda-item" data-atividade="${a.id}" style="${feita ? "opacity:.65;" : ""}">
        <div style="display:flex;align-items:flex-start;gap:.4rem">
          <input type="checkbox" data-acao="alternar" ${feita ? "checked" : ""} style="width:auto;margin-top:.2rem;cursor:pointer" title="Marcar como concluída">
          <div style="flex:1;${feita ? "text-decoration:line-through" : ""}">
            <strong>${escapar(a.titulo)}</strong><br>
            <small style="color:var(--text-secondary)">${escapar(nomeMateria(a.materiaId))}</small>
          </div>
        </div>
        <div style="display:flex;gap:.3rem;flex-wrap:wrap">
          ${a.horario ? `<span class="badge-horario">⏰ ${escapar(a.horario)}</span>` : ""}
          ${atrasada ? '<span class="badge-atrasada">Atrasada</span>' : ""}
        </div>
        <div class="agenda-item-acoes">
          <button type="button" class="btn-xs" data-acao="tirar-agenda" title="Remover da agenda (mantém a atividade salva na grade)">Tirar da agenda</button>
          <button type="button" class="btn-xs btn-xs-danger" data-acao="excluir-atividade" title="Excluir atividade definitivamente">Excluir</button>
        </div>
      </div>`;
  };

  const itemSemDataHtml = (a) => {
    const feita = a.status === "concluida";
    return `
      <div class="agenda-item" data-atividade="${a.id}" style="flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem">
        <div style="display:flex;align-items:center;gap:.5rem;${feita ? "opacity:.6;text-decoration:line-through" : ""}">
          <input type="checkbox" data-acao="alternar" ${feita ? "checked" : ""} style="width:auto;cursor:pointer">
          <div>
            <strong>${escapar(a.titulo)}</strong>
            <small style="color:var(--text-secondary)"> · ${escapar(nomeMateria(a.materiaId))}</small>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap">
          <input type="date" data-campo-data value="${chave(hoje())}" style="width:auto;padding:.3rem .5rem;font-size:.82rem">
          <button type="button" class="btn-xs" data-acao="agendar">Agendar</button>
          <button type="button" class="btn-xs btn-xs-danger" data-acao="excluir-atividade">Excluir</button>
        </div>
      </div>`;
  };

  function desenhar() {
    const fim = new Date(inicio.getTime() + 6 * DIA_MS);
    document.querySelector("#titulo-semana").textContent = `${br(inicio)} a ${br(fim)}`;
    const hojeChave = chave(hoje());

    colunas.forEach((coluna, i) => {
      const dia = new Date(inicio.getTime() + i * DIA_MS);
      const k = chave(dia);
      const doDia = atividades
        .filter((a) => a.dataLimite === k)
        .sort((x, y) => (x.horario || "99:99").localeCompare(y.horario || "99:99"));
      coluna.style.borderColor = k === hojeChave ? "var(--accent-purple)" : "";
      coluna.innerHTML = `<h4>${nomes[i]} <small style="color:var(--text-secondary)">${br(dia)}</small></h4>${doDia.map(itemAgendaHtml).join("")}`;
    });

    const sem = atividades.filter((a) => !a.dataLimite);
    semData.innerHTML = `<h3>Atividades sem data agendada</h3>${sem.map(itemSemDataHtml).join("") || '<p style="color:var(--text-secondary)">Nenhuma atividade pendente de agendamento.</p>'}`;
  }

  async function recarregar(mensagemOk = "") {
    [materias, atividades] = await Promise.all([listarMaterias(), listarAtividades()]);
    desenhar();
    if (mensagemOk && msgGlobal) mostrarMensagem(msgGlobal, mensagemOk, "ok");
  }

  async function tratarAcao(evento) {
    const botao = evento.target.closest("[data-acao]");
    if (!botao) return;
    const item = botao.closest("[data-atividade]");
    const id = Number(item?.dataset.atividade);
    const atividade = atividades.find((a) => a.id === id);
    if (!atividade) return;

    try {
      switch (botao.dataset.acao) {
        case "alternar":
          await atualizarAtividade(id, { status: botao.checked ? "concluida" : "pendente" });
          await recarregar();
          break;
        case "tirar-agenda": {
          const ok = await confirmarAcao({
            titulo: "Remover da agenda",
            mensagem: `Deseja remover "${atividade.titulo}" do calendário semanal? A atividade continuará salva na sua Grade.`,
            textoConfirmar: "Remover da agenda",
          });
          if (ok) {
            await removerDaAgenda(id);
            await recarregar(`"${atividade.titulo}" removida da agenda.`);
          }
          break;
        }
        case "agendar": {
          const inputData = item.querySelector("[data-campo-data]");
          const dataEscolhida = inputData?.value;
          if (!dataEscolhida) return;
          await atualizarAtividade(id, { dataLimite: dataEscolhida });
          await recarregar(`"${atividade.titulo}" agendada com sucesso!`);
          break;
        }
        case "excluir-atividade": {
          const ok = await confirmarAcao({
            titulo: "Excluir atividade",
            mensagem: `Deseja excluir permanentemente "${atividade.titulo}" do sistema?`,
            textoConfirmar: "Sim, excluir",
          });
          if (ok) {
            await excluirAtividade(id);
            await recarregar(`Atividade "${atividade.titulo}" excluída.`);
          }
          break;
        }
      }
    } catch (erro) {
      if (msgGlobal) mostrarMensagem(msgGlobal, erro.message, "erro");
    }
  }

  grade.addEventListener("click", tratarAcao);
  semData.addEventListener("click", tratarAcao);

  document.querySelector("#semana-anterior").addEventListener("click", () => { inicio = new Date(inicio.getTime() - 7 * DIA_MS); desenhar(); });
  document.querySelector("#semana-seguinte").addEventListener("click", () => { inicio = new Date(inicio.getTime() + 7 * DIA_MS); desenhar(); });

  try {
    await recarregar();
    msg.remove();
  } catch (erro) {
    msg.textContent = erro.message;
    msg.style.color = "#ef4444";
  }
}
