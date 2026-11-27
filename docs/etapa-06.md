# Documentação da Etapa 06 — API REST da Aplicação

> **Nota:** a partir da Etapa 07 os dados deixaram de ficar em `db.json` e passaram para um banco SQLite. Veja [`etapa-07.md`](etapa-07.md). Os endpoints de matérias descritos aqui continuam iguais.

API construída com **Node.js + Express**. Recurso principal: **matérias** (`/api/materias`).
O mesmo servidor entrega o front-end, então tudo sobe com um comando.

## 1. Como executar
```bash
npm install          # instala o Express (uma vez)
npm start            # http://localhost:3000   (ou: node server/server.js)
npm test             # 14 testes automatizados da API
```
- Porta diferente: `PORT=3001 npm start` (PowerShell: `$env:PORT=3001; npm start`).
- Latência artificial de 800 ms para demonstrar o "Carregando..." do front. Para desligar: `LATENCIA_MS=0 npm start`.
- Persistência: arquivo `server/db.json` (variável `DB_FILE` troca o caminho).

## 2. Estrutura do servidor
```text
server/
├── server.js                    # inicia o servidor (listen)
├── app.js                       # monta middlewares, rotas e arquivos estáticos
├── routes/materiasRoutes.js     # mapa das rotas
├── controllers/materiasController.js   # regra de cada operação
├── repositories/materiasRepository.js  # leitura/gravação em db.json
├── middlewares/
│   ├── validarMateria.js        # validação de id e do corpo
│   ├── erros.js                 # 404 de rota e tratador central de erros
│   └── simulacao.js             # latência e erro simulado (demonstração do front)
├── utils/ApiError.js            # erro com status e código
└── db.json                      # dados
test/api.test.js                 # testes de integração
docs/postman/                    # coleção Postman
```

## 3. Modelo do recurso `Materia`
| Campo | Tipo | Regras |
| :--- | :--- | :--- |
| `id` | inteiro | gerado pelo servidor; não pode ser alterado |
| `nome` | texto | **obrigatório**, até 100 caracteres, único (sem diferenciar maiúsculas) |
| `topico` | texto | opcional, até 50 caracteres (padrão `""`) |
| `descricao` | texto | opcional, até 500 caracteres (padrão `""`) |

Textos são aparados (`trim`). Campos desconhecidos são ignorados.

## 4. Endpoints
| Método | Rota | Descrição | Sucesso | Erros possíveis |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/api/materias` | Lista (aceita `?busca=texto` no nome) | 200 | 500 |
| GET | `/api/materias/:id` | Consulta individual | 200 | 400, 404 |
| POST | `/api/materias` | Cria | 201 + `Location` | 400, 409, 422 |
| PUT | `/api/materias/:id` | Substitui todos os campos | 200 | 400, 404, 409, 422 |
| PATCH | `/api/materias/:id` | Altera só os campos enviados | 200 | 400, 404, 409, 422 |
| DELETE | `/api/materias/:id` | Exclui | 204 (sem corpo) | 400, 404 |

## 5. Códigos HTTP usados
| Código | Quando |
| :--- | :--- |
| 200 OK | consulta, PUT e PATCH com sucesso |
| 201 Created | POST com sucesso (envia o cabeçalho `Location`) |
| 204 No Content | DELETE com sucesso |
| 400 Bad Request | JSON malformado, corpo que não é objeto, `id` que não é inteiro positivo |
| 404 Not Found | matéria ou rota inexistente |
| 409 Conflict | já existe matéria com o mesmo nome |
| 422 Unprocessable Entity | JSON válido, mas campos inválidos (vazio, tipo errado, tamanho) |
| 500 Internal Server Error | falha inesperada do servidor |

## 6. Formato padrão de erro
Todo erro da API usa o mesmo JSON:
```json
{ "erro": { "codigo": "VALIDACAO", "mensagem": "Os dados enviados são inválidos.",
            "detalhes": [ { "campo": "nome", "mensagem": "O campo não pode ficar vazio." } ] } }
```
`detalhes` só aparece em erros de validação. Códigos: `REQUISICAO_INVALIDA`, `VALIDACAO`, `NAO_ENCONTRADO`, `CONFLITO`, `ERRO_INTERNO`.

## 7. Exemplos de requisições e respostas
As respostas abaixo foram obtidas rodando a API de verdade.

### Listar — `GET /api/materias`
```bash
curl http://localhost:3000/api/materias
```
`200 OK`
```json
[
  { "id": 1, "nome": "Algoritmos", "topico": "Prova", "descricao": "Revisar ordenação e complexidade." },
  { "id": 2, "nome": "Redes de Computadores", "topico": "Trabalho", "descricao": "Modelo OSI e TCP/IP." }
]
```

### Consultar por id — `GET /api/materias/1`
```bash
curl http://localhost:3000/api/materias/1
```
`200 OK`
```json
{ "id": 1, "nome": "Algoritmos", "topico": "Prova", "descricao": "Revisar ordenação e complexidade." }
```

### Criar — `POST /api/materias`
```bash
curl -X POST http://localhost:3000/api/materias \
  -H "Content-Type: application/json" \
  -d '{"nome":"Banco de Dados","topico":"Projeto","descricao":"Modelagem relacional"}'
```
`201 Created` · `Location: /api/materias/3`
```json
{ "id": 3, "nome": "Banco de Dados", "topico": "Projeto", "descricao": "Modelagem relacional" }
```

### Substituir — `PUT /api/materias/3`
```bash
curl -X PUT http://localhost:3000/api/materias/3 \
  -H "Content-Type: application/json" \
  -d '{"nome":"Banco de Dados I","topico":"Prova","descricao":"SQL e normalização"}'
```
`200 OK`
```json
{ "id": 3, "nome": "Banco de Dados I", "topico": "Prova", "descricao": "SQL e normalização" }
```

### Alterar parcialmente — `PATCH /api/materias/3`
```bash
curl -X PATCH http://localhost:3000/api/materias/3 \
  -H "Content-Type: application/json" -d '{"topico":"Trabalho"}'
```
`200 OK`
```json
{ "id": 3, "nome": "Banco de Dados I", "topico": "Trabalho", "descricao": "SQL e normalização" }
```

### Excluir — `DELETE /api/materias/3`
```bash
curl -X DELETE http://localhost:3000/api/materias/3
```
`204 No Content` (sem corpo)

### Erros
`GET /api/materias/99` → `404 Not Found`
```json
{ "erro": { "codigo": "NAO_ENCONTRADO", "mensagem": "Matéria 99 não encontrada." } }
```
`POST /api/materias` com `{"nome":""}` → `422 Unprocessable Entity`
```json
{ "erro": { "codigo": "VALIDACAO", "mensagem": "Os dados enviados são inválidos.",
            "detalhes": [ { "campo": "nome", "mensagem": "O campo não pode ficar vazio." } ] } }
```
`POST /api/materias` com `{nome:` → `400 Bad Request`
```json
{ "erro": { "codigo": "REQUISICAO_INVALIDA", "mensagem": "JSON inválido no corpo da requisição." } }
```
`POST /api/materias` com `{"nome":"algoritmos"}` → `409 Conflict`
```json
{ "erro": { "codigo": "CONFLITO", "mensagem": "Já existe uma matéria com o nome \"Algoritmos\"." } }
```
Erro simulado (usado pelo front, `grade.html?erro=1`): cabeçalho `X-Simular-Erro: 1` → `500`.

## 8. Testando com Postman / Insomnia
Importe `docs/postman/my-study.postman_collection.json` (Postman: *Import*; Insomnia: *Import → From File*). A variável `baseUrl` vem como `http://localhost:3000`. Execute a pasta **Sucesso** em ordem (o POST guarda o `id` criado em `materiaId`) e depois a pasta **Erros**. Cada requisição já traz testes de status.

## 9. Matriz de evidências
| Requisito | Evidência | Arquivo |
| :--- | :--- | :--- |
| Pelo menos um recurso principal | `/api/materias` | `routes/materiasRoutes.js` |
| GET consulta / GET individual | `listar`, `obter` | `controllers/materiasController.js` |
| POST criação | `criar` (201 + Location) | idem |
| PUT ou PATCH alteração | `substituir` (PUT) e `alterar` (PATCH) | idem |
| DELETE exclusão | `excluir` (204) | idem |
| HTTP adequado | verbos e rotas REST, `Location`, `204` sem corpo | `routes/`, `controllers/` |
| JSON | `express.json()` e `res.json()` | `app.js` |
| Códigos HTTP coerentes | seção 5 | `controllers/`, `middlewares/erros.js` |
| Validar entradas | tipos, obrigatoriedade, tamanho, `id` inteiro, duplicidade | `middlewares/validarMateria.js` |
| Erros consistentes | formato único `{ erro: { codigo, mensagem, detalhes } }` | `middlewares/erros.js`, `utils/ApiError.js` |
| Organizar as rotas | routes → controller → repository | `server/` |
| Testes com Postman/curl | coleção Postman + exemplos curl + `npm test` | `docs/postman/`, seção 7, `test/` |
| Entrega: documentação, exemplos, instruções | este documento | `docs/etapa-06.md` |
