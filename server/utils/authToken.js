// Utilitários nativos de hash de senha (scrypt) e token assinado (HMAC-SHA256).
const crypto = require("crypto");

const SEGREDO = process.env.JWT_SECRET || "mystudy-chave-secreta-2026";
const EXPIRACAO_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

function gerarHashSenha(senha) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(senha, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verificarSenha(senha, armazenada) {
  if (!armazenada || !armazenada.includes(":")) return false;
  const [salt, hashOriginal] = armazenada.split(":");
  const hashTentativa = crypto.scryptSync(senha, salt, 64);
  const bufOriginal = Buffer.from(hashOriginal, "hex");
  if (bufOriginal.length !== hashTentativa.length) return false;
  return crypto.timingSafeEqual(bufOriginal, hashTentativa);
}

function gerarToken(usuario) {
  const payload = {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    exp: Date.now() + EXPIRACAO_MS,
  };
  const dados = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const assinatura = crypto.createHmac("sha256", SEGREDO).update(dados).digest("base64url");
  return `${dados}.${assinatura}`;
}

function verificarToken(token) {
  if (!token || typeof token !== "string") return null;
  const partes = token.split(".");
  if (partes.length !== 2) return null;
  const [dados, assinatura] = partes;
  const esperado = crypto.createHmac("sha256", SEGREDO).update(dados).digest("base64url");
  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(dados, "base64url").toString("utf8"));
    if (payload.exp && Date.now() > payload.exp) return null;
    return { id: payload.id, nome: payload.nome, email: payload.email };
  } catch {
    return null;
  }
}

module.exports = { gerarHashSenha, verificarSenha, gerarToken, verificarToken };
