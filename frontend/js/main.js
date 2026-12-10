// Ponto de entrada: inicializa a sessão e os módulos de cada página.
import { iniciarSessao } from "./ui/sessao.js";
import { iniciarLogin } from "./pages/login.js";
import { iniciarCadastro } from "./pages/cadastro.js";
import { iniciarRecuperacao } from "./pages/recuperacao.js";
import { iniciarGrade } from "./pages/grade.js";
import { iniciarCadastroMateria } from "./pages/cadastrarMateria.js";
import { iniciarCronograma } from "./pages/cronograma.js";
import { iniciarGerarRoteiro } from "./pages/gerarRoteiro.js";
import { iniciarDashboard } from "./pages/dashboard.js";

iniciarSessao();
iniciarLogin();
iniciarCadastro();
iniciarRecuperacao();
iniciarGrade();
iniciarCadastroMateria();
iniciarCronograma();
iniciarGerarRoteiro();
iniciarDashboard();
