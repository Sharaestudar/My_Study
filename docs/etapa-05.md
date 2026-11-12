# Documentação da Etapa 05 — Modularização e Comunicação Assíncrona

## 1. Como executar
Os módulos ES (`import/export`) não funcionam via `file://`, por isso há um servidor simulado (sem dependências):

```bash
node server/server.js   # http://localhost:3000
```

Para demonstrar **erro**: abra `http://localhost:3000/grade.html?erro=1` (o servidor responde HTTP 500) ou pare o servidor (erro de conexão).

## 2. Estrutura modular
```text
frontend/js/
├── main.js                       # ponto de entrada
├── config.js                     # URL da API e timeout
├── services/
│   ├── api.js                    # cliente Fetch genérico (async/await, timeout, ApiError)
│   └── materiasService.js        # endpoints de matérias
├── pages/
│   ├── cadastro.js               # validação do cadastro de usuário
│   ├── grade.js                  # consulta + filtro
│   └── cadastrarMateria.js       # envio ao servidor
└── ui/estado.js                  # carregando / erro / mensagens
server/
├── server.js                     # servidor simulado (Node http) + estáticos
└── db.json                       # dados simulados
```
O antigo `script.js` único foi removido e o `localStorage` foi substituído pela API.

## 3. Matriz de evidências
| Requisito | Evidência | Arquivo |
| :--- | :--- | :--- |
| Separar em módulos | `import`/`export`, `type="module"` | `frontend/js/**` |
| Evitar arquivo único | 8 módulos por responsabilidade | `frontend/js/**` |
| Chamadas assíncronas / Fetch API | `fetch(...)` | `services/api.js` |
| Promises / async-await | `async function`, `await`, `.catch` | `api.js`, `grade.js`, `cadastrarMateria.js` |
| Consulta | `GET /api/materias` | `pages/grade.js` |
| Envio ao servidor | `POST /api/materias` | `pages/cadastrarMateria.js` |
| Carregamento | "⏳ Carregando matérias..." / botão "Salvando..." | `ui/estado.js`, `cadastrarMateria.js` |
| Sucesso | lista renderizada / "Matéria cadastrada com sucesso!" | `grade.js`, `cadastrarMateria.js` |
| Erro | mensagem + "Tentar novamente"; timeout; HTTP 4xx/5xx; servidor offline | `api.js`, `ui/estado.js` |
| Serviço simulado | mock server com latência de 800 ms | `server/server.js` |
