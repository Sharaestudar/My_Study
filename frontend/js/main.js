// Ponto de entrada: inicializa os módulos de cada página.
import { iniciarCadastro } from "./pages/cadastro.js";
import { iniciarGrade } from "./pages/grade.js";
import { iniciarCadastroMateria } from "./pages/cadastrarMateria.js";
import { iniciarCronograma } from "./pages/cronograma.js";
import { iniciarGerarRoteiro } from "./pages/gerarRoteiro.js";
import { iniciarDashboard } from "./pages/dashboard.js";

iniciarCadastro();
iniciarGrade();
iniciarCadastroMateria();
iniciarCronograma();
iniciarGerarRoteiro();
iniciarDashboard();
