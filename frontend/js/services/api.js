// Cliente HTTP genérico baseado na Fetch API, com async/await,
// timeout, envio automático de token JWT/HMAC e erros padronizados (ApiError).
import { API_URL, TIMEOUT_MS } from "../config.js";

export class ApiError extends Error {
  constructor(mensagem, status = 0) {
    super(mensagem);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function requisicao(caminho, { metodo = "GET", corpo, headers = {} } = {}) {
  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), TIMEOUT_MS);
  const token = localStorage.getItem("mystudy_token");

  try {
    const resposta = await fetch(API_URL + caminho, {
      method: metodo,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: controlador.signal,
    });

    const dados = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      if (resposta.status === 401 && !caminho.startsWith("/auth/")) {
        localStorage.removeItem("mystudy_token");
        localStorage.removeItem("mystudy_usuario");
        window.location.href = "index.html";
      }
      // Erros de validação (422) trazem a lista de campos inválidos em "detalhes".
      const detalhes = dados?.erro?.detalhes?.map((d) => `${d.campo}: ${d.mensagem}`).join(" ");
      const base = dados?.erro?.mensagem || dados?.erro || `Falha na requisição (HTTP ${resposta.status}).`;
      throw new ApiError(detalhes ? `${base} ${detalhes}` : base, resposta.status);
    }
    return dados;
  } catch (erro) {
    if (erro instanceof ApiError) throw erro;
    if (erro.name === "AbortError") throw new ApiError("O servidor demorou demais para responder.");
    throw new ApiError("Não foi possível conectar ao servidor. Verifique se ele está em execução.");
  } finally {
    clearTimeout(timer);
  }
}
