// Serviço de autenticação: cadastro, login, perfil e recuperação de senha.
import { requisicao } from "./api.js";

export const registrarUsuario = (dados) =>
  requisicao("/auth/register", { metodo: "POST", corpo: dados });

export const loginUsuario = (credenciais) =>
  requisicao("/auth/login", { metodo: "POST", corpo: credenciais });

export const recuperarSenhaUsuario = (dados) =>
  requisicao("/auth/recuperar-senha", { metodo: "POST", corpo: dados });

export const obterPerfil = () =>
  requisicao("/auth/me");
