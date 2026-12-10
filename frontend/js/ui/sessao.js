// Gerenciamento de sessão no navegador (login, proteção de páginas internas e logout).
const CHAVE_TOKEN = "mystudy_token";
const CHAVE_USUARIO = "mystudy_usuario";

export function salvarSessao({ token, usuario }) {
  localStorage.setItem(CHAVE_TOKEN, token);
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

export function obterUsuarioLogado() {
  try {
    const bruto = localStorage.getItem(CHAVE_USUARIO);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function encerrarSessao() {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_USUARIO);
}

export function iniciarSessao() {
  const layoutInterno = document.body.classList.contains("app-layout");
  const token = localStorage.getItem(CHAVE_TOKEN);
  const usuario = obterUsuarioLogado();

  // Páginas internas exigem usuário autenticado
  if (layoutInterno && (!token || !usuario)) {
    window.location.href = "index.html";
    return null;
  }

  // Exibe badge com o nome do estudante na barra lateral
  const sidebar = document.querySelector(".sidebar");
  if (sidebar && usuario) {
    const badge = document.createElement("div");
    badge.className = "user-badge";
    badge.innerHTML = `<span>Estudante</span><strong>${usuario.nome.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</strong>`;
    const nav = sidebar.querySelector("nav");
    if (nav) sidebar.insertBefore(badge, nav);
  }

  // Botão Sair limpa a sessão
  document.querySelectorAll('[data-acao="sair"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      encerrarSessao();
      window.location.href = "index.html";
    });
  });

  return usuario;
}
