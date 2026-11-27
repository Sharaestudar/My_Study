// Página Grade: CRUD completo de matérias e atividades, consumindo a API (SQLite).
import { listarMaterias, atualizarMateria, excluirMateria } from "../services/materiasService.js";
import { listarAtividades, criarAtividade, atualizarAtividade, excluirAtividade } from "../services/atividadesService.js";
import { mostrarCarregando, mostrarErro, escapar } from "../ui/estado.js";

let materias = [];
let atividades = [];
let container;

const formatarData = (iso) => (iso ? iso.split("-").reverse().join("/") : "sem prazo");

function htmlAtividade(a) {
  const feita = a.status === "concluida";
  return `
    <li class="atividade" data-atividade="${a.id}" style="display:flex;align-items:center;gap:.6rem;margin-top:.5rem;">
      <input type="checkbox" data-acao="alternar" ${feita ? "checked" : ""} style="width:auto" aria-label="Concluir ${escapar(a.titulo)}">
      <span style="flex:1;${feita ? "text-decoration:line-through;opacity:.6" : ""}">
        ${escapar(a.titulo)} <small style="color:var(--text-secondary)">· ${formatarData(a.dataLimite)}</small>
      </span>
      <button type="button" data-acao="excluir-atividade" class="link-inline" style="background:none;border:none;color:#ef4444">Excluir</button>
    </li>`;
}

function htmlCard(m) {
  const lista = atividades.filter((a) => a.materiaId === m.id);
  const feitas = lista.filter((a) => a.status === "concluida").length;
  return `
    <div class="card-panel" data-materia="${m.id}" style="margin-top:1rem">
      <div data-visao>
        <h3>${escapar(m.nome)}</h3>
        <p><strong>Tópico:</strong> ${escapar(m.topico) || "Geral"}</p>
        <p>${escapar(m.descricao) || "Sem descrição."}</p>
        <div style="display:flex;gap:1rem;margin-top:.5rem">
          <button type="button" data-acao="editar" class="link-inline" style="background:none;border:none">Editar</button>
          <button type="button" data-acao="excluir-materia" class="link-inline" style="background:none;border:none;color:#ef4444">Excluir</button>
        </div>
      </div>

      <form data-form-edicao hidden>
        <div><label>Nome:*</label><input name="nome" value="${escapar(m.nome)}" maxlength="100" required></div>
        <div><label>Tópico:</label><input name="topico" value="${escapar(m.topico)}" maxlength="50"></div>
        <div><label>Descrição:</label><textarea name="descricao" rows="2" maxlength="500">${escapar(m.descricao)}</textarea></div>
        <div style="display:flex;gap:1rem">
          <button type="submit" class="btn-primary" style="width:auto;padding:.5rem 1rem">Salvar</button>
          <button type="button" data-acao="cancelar-edicao" class="link-inline" style="background:none;border:none">Cancelar</button>
        </div>
      </form>

      <hr style="border:0;border-top:1px solid var(--border-color);margin:1rem 0">
      <h4>Atividades <small style="color:var(--text-secondary)">(${feitas}/${lista.length} concluídas)</small></h4>
      <ul style="list-style:none">${lista.map(htmlAtividade).join("") || '<li style="color:var(--text-secondary)">Nenhuma atividade ainda.</li>'}</ul>

      <form data-form-atividade style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.8rem">
        <input name="titulo" placeholder="Nova atividade" maxlength="120" required style="flex:2;min-width:160px">
        <input name="dataLimite" type="date" style="flex:1;min-width:140px">
        <button type="submit" class="btn-primary" style="width:auto;padding:.5rem 1rem;margin:0">Adicionar</button>
      </form>
      <p data-msg role="status" aria-live="polite" style="color:#ef4444;margin-top:.5rem"></p>
    </div>`;
}

function renderizar(termo = "") {
  const lista = materias.filter((m) => m.nome.toLowerCase().includes(termo.toLowerCase()));
  container.innerHTML = lista.length
    ? lista.map(htmlCard).join("")
    : `<div class="card-panel"><h3>Minhas Matérias</h3><p>Nenhuma matéria encontrada.</p></div>`;
}

async function carregar() {
  mostrarCarregando(container, "Carregando matérias...");
  try {
    [materias, atividades] = await Promise.all([listarMaterias(), listarAtividades()]);
    renderizar(document.querySelector("#campo-busca")?.value ?? "");
  } catch (erro) {
    mostrarErro(container, erro.message, carregar);
  }
}

// Executa uma operação, recarrega os dados e mostra erro no cartão se falhar.
async function executar(card, operacao) {
  const msg = card.querySelector("[data-msg]");
  msg.textContent = "";
  try {
    await operacao();
    await carregar();
  } catch (erro) {
    msg.textContent = erro.message;
  }
}

function aoClicar(evento) {
  const botao = evento.target.closest("[data-acao]");
  if (!botao) return;
  const card = botao.closest("[data-materia]");
  const materiaId = Number(card.dataset.materia);
  const atividadeId = Number(botao.closest("[data-atividade]")?.dataset.atividade);

  switch (botao.dataset.acao) {
    case "editar":
      card.querySelector("[data-visao]").hidden = true;
      card.querySelector("[data-form-edicao]").hidden = false;
      break;
    case "cancelar-edicao":
      card.querySelector("[data-visao]").hidden = false;
      card.querySelector("[data-form-edicao]").hidden = true;
      break;
    case "excluir-materia": {
      const m = materias.find((x) => x.id === materiaId);
      if (confirm(`Excluir a matéria "${m.nome}" e todas as suas atividades? Essa ação não pode ser desfeita.`)) {
        executar(card, () => excluirMateria(materiaId));
      }
      break;
    }
    case "alternar":
      executar(card, () => atualizarAtividade(atividadeId, { status: botao.checked ? "concluida" : "pendente" }));
      break;
    case "excluir-atividade":
      if (confirm("Excluir esta atividade?")) executar(card, () => excluirAtividade(atividadeId));
      break;
  }
}

function aoEnviar(evento) {
  const form = evento.target;
  const card = form.closest("[data-materia]");
  if (!card) return;
  evento.preventDefault();
  const materiaId = Number(card.dataset.materia);
  const dados = Object.fromEntries(new FormData(form));

  if (form.matches("[data-form-edicao]")) {
    executar(card, () => atualizarMateria(materiaId, dados));
  } else if (form.matches("[data-form-atividade]")) {
    executar(card, () => criarAtividade(materiaId, { titulo: dados.titulo, dataLimite: dados.dataLimite || null }));
  }
}

export function iniciarGrade() {
  container = document.querySelector("#lista-materias");
  if (!container) return;

  container.addEventListener("click", aoClicar);
  container.addEventListener("submit", aoEnviar);

  document.querySelector("#campo-busca")?.addEventListener("input", (e) => renderizar(e.target.value));
  carregar();
}
