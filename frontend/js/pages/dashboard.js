// Página Dashboard: resumo calculado do banco + cronômetro interativo de sessão ativa.
import { listarMaterias } from "../services/materiasService.js";
import { listarAtividades, atualizarAtividade } from "../services/atividadesService.js";
import { escapar, mostrarMensagem } from "../ui/estado.js";
import { obterUsuarioLogado } from "../ui/sessao.js";

const chave = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const br = (iso) => iso.split("-").reverse().join("/");

export async function iniciarDashboard() {
  const grade = document.querySelector(".dashboard-cards-grid");
  if (!grade) return;

  const usuario = obterUsuarioLogado();
  const saudacao = document.querySelector("#saudacao-usuario");
  if (saudacao && usuario) {
    saudacao.textContent = `Olá, ${usuario.nome}! Veja o seu progresso hoje.`;
  }

  const [cardMeta, cardAtraso] = grade.querySelectorAll(".card-panel");
  const textoMeta = cardMeta.querySelector("p");
  const barra = cardMeta.querySelector(".progress-fill");
  const numero = cardAtraso.querySelector(".stat-number");
  const botao = cardAtraso.querySelector("button");

  const cardProgresso = document.createElement("section");
  cardProgresso.className = "card-panel";
  cardProgresso.innerHTML = "<h3>Progresso por Matéria</h3><p>Carregando...</p>";
  grade.appendChild(cardProgresso);

  const lista = document.createElement("ul");
  lista.hidden = true;
  lista.style.cssText = "list-style:none;margin-top:.8rem;text-align:left";
  cardAtraso.appendChild(lista);

  botao.addEventListener("click", () => {
    lista.hidden = !lista.hidden;
    botao.textContent = lista.hidden ? "Visualizar Pendências" : "Ocultar Pendências";
  });

  let materias = [];
  let atividades = [];

  async function atualizarPainel() {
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

    // Meta diária
    const deHoje = atividades.filter((a) => a.dataLimite === hoje);
    const feitasHoje = deHoje.filter((a) => a.status === "concluida").length;
    textoMeta.innerHTML = deHoje.length
      ? `Você completou <strong>${feitasHoje} de ${deHoje.length}</strong> atividades com prazo hoje.`
      : "Nenhuma atividade com prazo para hoje.";
    barra.style.width = deHoje.length ? `${Math.round((feitasHoje / deHoje.length) * 100)}%` : "0%";

    // Pendências atrasadas
    const atrasadas = atividades.filter((a) => a.status === "pendente" && a.dataLimite && a.dataLimite < hoje);
    numero.textContent = atrasadas.length;
    lista.innerHTML = atrasadas.map((a) =>
      `<li style="margin-top:.4rem"><strong>${escapar(a.titulo)}</strong> <small style="color:var(--text-secondary)">· ${escapar(nomeMateria(a.materiaId))} · venceu em ${br(a.dataLimite)}</small></li>`
    ).join("") || '<li style="color:var(--text-secondary)">Nenhuma pendência atrasada. 🎉</li>';

    // Progresso por matéria
    cardProgresso.innerHTML = "<h3>Progresso por Matéria</h3>" + (materias.map((m) => {
      const todas = atividades.filter((a) => a.materiaId === m.id);
      const feitas = todas.filter((a) => a.status === "concluida").length;
      const pct = todas.length ? Math.round((feitas / todas.length) * 100) : 0;
      return `<p style="margin-top:.6rem">${escapar(m.nome)} <small style="color:var(--text-secondary)">· ${feitas}/${todas.length}</small></p>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>`;
    }).join("") || "<p>Nenhuma matéria cadastrada.</p>");

    // Atualiza seletor da sessão ativa
    const selectSessao = document.querySelector("#select-atividade-sessao");
    if (selectSessao) {
      const pendentes = atividades.filter((a) => a.status === "pendente");
      selectSessao.innerHTML = pendentes.length
        ? pendentes.map((a) => `<option value="${a.id}">${escapar(a.titulo)} (${escapar(nomeMateria(a.materiaId))})</option>`).join("")
        : '<option value="">Nenhuma atividade pendente no momento</option>';
    }
  }

  // Cronômetro interativo de sessão ativa
  const painelSessao = document.querySelector("#painel-sessao");
  const btnAbrir = document.querySelector("#btn-abrir-sessao");
  const btnFechar = document.querySelector("#btn-fechar-sessao");
  const display = document.querySelector("#timer-display");
  const btnIniciar = document.querySelector("#btn-timer-iniciar");
  const btnPausar = document.querySelector("#btn-timer-pausar");
  const btnResetar = document.querySelector("#btn-timer-resetar");
  const btnConcluir = document.querySelector("#btn-timer-concluir");
  const msgSessao = document.querySelector("#msg-sessao");

  let segundosRestantes = 25 * 60;
  let intervalo = null;

  const renderTimer = () => {
    const min = String(Math.floor(segundosRestantes / 60)).padStart(2, "0");
    const seg = String(segundosRestantes % 60).padStart(2, "0");
    if (display) display.textContent = `${min}:${seg}`;
  };

  btnAbrir?.addEventListener("click", () => {
    painelSessao.hidden = false;
    painelSessao.scrollIntoView({ behavior: "smooth" });
  });

  btnFechar?.addEventListener("click", () => {
    painelSessao.hidden = true;
  });

  btnIniciar?.addEventListener("click", () => {
    if (intervalo) return;
    btnIniciar.disabled = true;
    btnPausar.disabled = false;
    mostrarMensagem(msgSessao, "Sessão de estudo em andamento...", "ok");
    intervalo = setInterval(() => {
      if (segundosRestantes > 0) {
        segundosRestantes -= 1;
        renderTimer();
      } else {
        clearInterval(intervalo);
        intervalo = null;
        btnIniciar.disabled = false;
        btnPausar.disabled = true;
        mostrarMensagem(msgSessao, "Tempo concluído! Clique em 'Concluir atividade' para registrar.", "ok");
      }
    }, 1000);
  });

  btnPausar?.addEventListener("click", () => {
    clearInterval(intervalo);
    intervalo = null;
    btnIniciar.disabled = false;
    btnPausar.disabled = true;
    mostrarMensagem(msgSessao, "Sessão pausada.", "ok");
  });

  btnResetar?.addEventListener("click", () => {
    clearInterval(intervalo);
    intervalo = null;
    segundosRestantes = 25 * 60;
    renderTimer();
    btnIniciar.disabled = false;
    btnPausar.disabled = true;
    msgSessao.textContent = "";
  });

  btnConcluir?.addEventListener("click", async () => {
    const select = document.querySelector("#select-atividade-sessao");
    const id = Number(select?.value);
    if (!id) {
      mostrarMensagem(msgSessao, "Selecione uma atividade pendente para concluir.", "erro");
      return;
    }
    clearInterval(intervalo);
    intervalo = null;
    btnIniciar.disabled = false;
    btnPausar.disabled = true;
    try {
      await atualizarAtividade(id, { status: "concluida" });
      segundosRestantes = 25 * 60;
      renderTimer();
      mostrarMensagem(msgSessao, "Atividade marcada como concluída!", "ok");
      await atualizarPainel();
    } catch (erro) {
      mostrarMensagem(msgSessao, erro.message, "erro");
    }
  });

  await atualizarPainel();
}
