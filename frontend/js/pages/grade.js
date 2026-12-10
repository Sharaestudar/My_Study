// Página Grade: CRUD completo de matérias e atividades, consumindo a API (SQLite).
import { listarMaterias, atualizarMateria, excluirMateria } from "../services/materiasService.js";
import { listarAtividades, criarAtividade, atualizarAtividade, excluirAtividade } from "../services/atividadesService.js";
import { mostrarCarregando, mostrarErro, mostrarMensagem, escapar } from "../ui/estado.js";
import { confirmarAcao } from "../ui/modalConfirmacao.js";

let materias = [];
let atividades = [];
let container;
let msgGlobal;

const hojeIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const formatarData = (iso) => (iso ? iso.split("-").reverse().join("/") : "sem prazo");

function htmlAtividade(a) {
  const feita = a.status === "concluida";
  const atrasada = !feita && a.dataLimite && a.dataLimite < hojeIso();
  return `
    <li class="atividade" data-atividade="${a.id}" style="display:flex;align-items:center;gap:.6rem;margin-top:.6rem;padding:.45rem .6rem;background:var(--bg-dark);border-radius:6px;border:1px solid var(--border-color);">
      <input type="checkbox" data-acao="alternar" ${feita ? "checked" : ""} style="width:auto;cursor:pointer" aria-label="Concluir ${escapar(a.titulo)}">
      <span style="flex:1;${feita ? "text-decoration:line-through;opacity:.6" : ""}">
        ${escapar(a.titulo)}
        <small style="color:var(--text-secondary)">· ${formatarData(a.dataLimite)}</small>
        ${a.horario ? `<span class="badge-horario">⏰ ${escapar(a.horario)}</span>` : ""}
        ${atrasada ? '<span class="badge-atrasada">Atrasada</span>' : ""}
      </span>
      <button type="button" data-acao="excluir-atividade" class="btn-xs btn-xs-danger" title="Excluir atividade">Excluir</button>
    </li>`;
}

function htmlCard(m) {
  const lista = atividades.filter((a) => a.materiaId === m.id);
  const feitas = lista.filter((a) => a.status === "concluida").length;
  return `
    <div class="card-panel" data-materia="${m.id}" style="margin-top:1rem">
      <div data-visao>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap">
          <div>
            <h3>${escapar(m.nome)}</h3>
            <p><strong>Tópico:</strong> ${escapar(m.topico) || "Geral"}</p>
            <p>${escapar(m.descricao) || "Sem descrição."}</p>
          </div>
          <div style="display:flex;gap:.5rem">
            <button type="button" data-acao="editar" class="btn-secondary" style="padding:.4rem .85rem;font-size:.85rem">Editar</button>
            <button type="button" data-acao="excluir-materia" class="btn-danger" style="padding:.4rem .85rem;font-size:.85rem">Excluir matéria</button>
          </div>
        </div>
      </div>

      <form data-form-edicao hidden>
        <div><label>Nome:*</label><input name="nome" value="${escapar(m.nome)}" maxlength="100" required></div>
        <div><label>Tópico:</label><input name="topico" value="${escapar(m.topico)}" maxlength="50"></div>
        <div><label>Descrição:</label><textarea name="descricao" rows="2" maxlength="500">${escapar(m.descricao)}</textarea></div>
        <div style="display:flex;gap:.75rem">
          <button type="submit" class="btn-primary" style="width:auto;padding:.5rem 1rem">Salvar</button>
          <button type="button" data-acao="cancelar-edicao" class="btn-secondary" style="padding:.5rem 1rem">Cancelar</button>
        </div>
      </form>

      <hr style="border:0;border-top:1px solid var(--border-color);margin:.75rem 0">
      <h4>Atividades <small style="color:var(--text-secondary)">(${feitas}/${lista.length} concluídas)</small></h4>
      <ul style="list-style:none">${lista.map(htmlAtividade).join("") || '<li style="color:var(--text-secondary)">Nenhuma atividade cadastrada nesta matéria.</li>'}</ul>

      <form data-form-atividade style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.8rem">
        <input name="titulo" placeholder="Nova atividade" maxlength="120" required style="flex:2;min-width:160px">
        <input name="dataLimite" type="date" style="flex:1;min-width:140px" title="Data limite">
        <input name="horario" type="time" style="flex:1;min-width:110px" title="Horário (opcional)">
        <button type="submit" class="btn-primary" style="width:auto;padding:.5rem 1rem;margin:0">Adicionar</button>
      </form>
      <p data-msg role="status" aria-live="polite" style="color:#ef4444;margin-top:.5rem"></p>
    </div>`;
}

function renderizar(termo = "") {
  const lista = materias.filter((m) => m.nome.toLowerCase().includes(termo.toLowerCase()));
  container.innerHTML = lista.length
    ? lista.map(htmlCard).join("")
    : `<div class="card-panel"><h3>Minhas Matérias</h3><p>Nenhuma matéria encontrada. Clique em <strong>+ Nova matéria</strong> para cadastrar.</p></div>`;
}

async function sincronizar() {
  [materias, atividades] = await Promise.all([listarMaterias(), listarAtividades()]);
  renderizar(document.querySelector("#campo-busca")?.value ?? "");
}

async function carregar() {
  mostrarCarregando(container, "Carregando matérias...");
  try {
    await sincronizar();
  } catch (erro) {
    mostrarErro(container, erro.message, carregar);
  }
}

async function executar(card, operacao, mensagemSucesso = "") {
  const msg = card?.querySelector("[data-msg]");
  if (msg) msg.textContent = "";
  try {
    await operacao();
    await sincronizar();
    if (mensagemSucesso && msgGlobal) mostrarMensagem(msgGlobal, mensagemSucesso, "ok");
  } catch (erro) {
    if (msg) msg.textContent = erro.message;
    else if (msgGlobal) mostrarMensagem(msgGlobal, erro.message, "erro");
  }
}

async function aoClicar(evento) {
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
      const ok = await confirmarAcao({
        titulo: "Excluir matéria",
        mensagem: `Tem certeza que deseja excluir a matéria "${m?.nome}"? Todas as atividades vinculadas a ela também serão removidas permanentemente.`,
        textoConfirmar: "Sim, excluir matéria",
      });
      if (ok) {
        await executar(card, () => excluirMateria(materiaId), `Matéria "${m?.nome}" excluída com sucesso.`);
      }
      break;
    }
    case "alternar":
      await executar(card, () => atualizarAtividade(atividadeId, { status: botao.checked ? "concluida" : "pendente" }));
      break;
    case "excluir-atividade": {
      const a = atividades.find((x) => x.id === atividadeId);
      const ok = await confirmarAcao({
        titulo: "Excluir atividade",
        mensagem: `Deseja excluir permanentemente a atividade "${a?.titulo}"?`,
        textoConfirmar: "Sim, excluir",
      });
      if (ok) {
        await executar(card, () => excluirAtividade(atividadeId), `Atividade "${a?.titulo}" excluída.`);
      }
      break;
    }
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
    executar(card, () => atualizarMateria(materiaId, dados), "Matéria atualizada com sucesso!");
  } else if (form.matches("[data-form-atividade]")) {
    executar(
      card,
      () =>
        criarAtividade(materiaId, {
          titulo: dados.titulo,
          dataLimite: dados.dataLimite || null,
          horario: dados.horario || null,
        }),
      "Atividade adicionada!"
    );
  }
}

export function iniciarGrade() {
  container = document.querySelector("#lista-materias");
  msgGlobal = document.querySelector("#msg-grade");
  if (!container) return;

  container.addEventListener("click", aoClicar);
  container.addEventListener("submit", aoEnviar);

  document.querySelector("#campo-busca")?.addEventListener("input", (e) => renderizar(e.target.value));
  carregar();
}
