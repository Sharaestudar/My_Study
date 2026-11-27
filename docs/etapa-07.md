# Documentação da Etapa 07 — Persistência e CRUD com Banco de Dados

Os dados deixaram de ficar em um arquivo JSON e passaram a ser gravados em um **banco de dados relacional (SQLite)**, com duas entidades relacionadas: **Matéria** e **Atividade**.

## 1. Escolha do banco de dados

**Escolhido: SQLite**, usado por meio do módulo `node:sqlite`, que já vem no Node.js 22.

| Critério | Por que o SQLite atende |
| :--- | :--- |
| Os dados são relacionais | Uma matéria tem várias atividades. Isso pede chave estrangeira, integridade e consultas com junção, que um banco relacional oferece nativamente. Por isso foi descartado um banco NoSQL. |
| Integridade garantida pelo banco | `FOREIGN KEY`, `UNIQUE`, `CHECK`, `NOT NULL` e `ON DELETE CASCADE` ficam no próprio banco, e não só no código. |
| Persistência real | Os dados ficam em um arquivo (`server/data/mystudy.db`) e sobrevivem a reinicializações. Há um teste automatizado que comprova isso. |
| Facilidade de execução | Não há servidor de banco para instalar, configurar usuário, senha ou porta. Quem receber o projeto roda com `node server/server.js`. |
| Sem dependência nativa | Por ser embutido no Node, não é preciso baixar nem compilar nenhum pacote para falar com o banco. |

**Por que não o PostgreSQL**, que estava previsto na proposta inicial: é mais robusto, mas exige instalar e manter um servidor, o que complica a execução por quem corrige o trabalho, sem trazer ganho para uma aplicação de um único usuário. A camada de dados foi isolada (seção 6) justamente para que a migração para o PostgreSQL seja simples quando o sistema precisar de vários usuários ao mesmo tempo.

**Limitações assumidas:** o SQLite aceita uma escrita por vez e não é indicado para muitos acessos simultâneos; e, no Node 22, o módulo `node:sqlite` é marcado como experimental (aparece um aviso no terminal). É preciso Node.js 22.13 ou superior.

## 2. Modelo do banco

```mermaid
erDiagram
    MATERIAS ||--o{ ATIVIDADES : "possui"
    MATERIAS {
        integer id PK
        text nome UK "obrigatório, até 100, sem repetir (ignora maiúsculas)"
        text topico "até 50"
        text descricao "até 500"
    }
    ATIVIDADES {
        integer id PK
        integer materia_id FK "obrigatório"
        text titulo "obrigatório, até 120"
        text descricao "até 500"
        text status "pendente | concluida"
        text data_limite "AAAA-MM-DD ou nulo"
    }
```

O script completo está em [`server/database/schema.sql`](../server/database/schema.sql).

## 3. Descrição das entidades

### Matéria (`materias`)
Disciplina cadastrada pelo estudante.

| Coluna | Tipo | Regras |
| :--- | :--- | :--- |
| `id` | inteiro | chave primária, gerada automaticamente |
| `nome` | texto | obrigatório, 1 a 100 caracteres, **único** sem diferenciar maiúsculas |
| `topico` | texto | até 50 caracteres, padrão vazio (ex.: Prova, Trabalho) |
| `descricao` | texto | até 500 caracteres, padrão vazio |

### Atividade (`atividades`)
Tarefa de estudo ligada a uma matéria.

| Coluna | Tipo | Regras |
| :--- | :--- | :--- |
| `id` | inteiro | chave primária, gerada automaticamente |
| `materia_id` | inteiro | obrigatório, **chave estrangeira** para `materias(id)` |
| `titulo` | texto | obrigatório, 1 a 120 caracteres |
| `descricao` | texto | até 500 caracteres, padrão vazio |
| `status` | texto | `pendente` (padrão) ou `concluida` |
| `data_limite` | texto | opcional, no formato `AAAA-MM-DD` |

## 4. Relacionamento
**Matéria 1 — N Atividade.** Cada atividade pertence a exatamente uma matéria; uma matéria pode ter várias atividades (ou nenhuma).
- A coluna `atividades.materia_id` referencia `materias.id`.
- Não é possível criar uma atividade para uma matéria que não existe (a API responde 404; o banco também recusaria por `FOREIGN KEY`).
- **`ON DELETE CASCADE`:** ao excluir uma matéria, as atividades dela são excluídas junto, evitando registros órfãos.
- A matéria de uma atividade **não pode ser trocada** depois de criada.

## 5. Instruções para criação do banco
O banco é criado **automaticamente na primeira vez** que o servidor inicia: o arquivo `server/data/mystudy.db` é criado, o `schema.sql` cria as tabelas e o `seed.sql` carrega 2 matérias e 3 atividades de exemplo. Isso acontece uma única vez; nas próximas execuções os dados existentes são preservados.

Requisito: **Node.js 22.13 ou superior** (`node -v`).
```bash
npm install                       # instala o Express (uma vez)
node server/server.js             # cria o banco (se não existir) e sobe a API
```
Para criar o banco sem subir o servidor, ou recriar do zero:
```bash
node server/database/init.js            # cria, se ainda não existir
node server/database/init.js --reset    # APAGA os dados e recria com os exemplos
```
(Os scripts `npm start`, `npm run db:init` e `npm run db:reset` fazem o mesmo.) A variável `DB_FILE` troca o local do arquivo, por exemplo `DB_FILE=C:\dados\estudo.db`. O arquivo do banco não vai para o GitHub (está no `.gitignore`).

## 6. Arquitetura e baixo acoplamento
```text
Rotas ──► Controllers ──► Repositórios ──► Conexão/SQLite
(HTTP)    (regras)        (único SQL)       (database/)
```
| Camada | Responsabilidade | Conhece o banco? |
| :--- | :--- | :--- |
| `routes/` e `middlewares/` | verbos HTTP, validação de entrada | não |
| `controllers/` | regras de cada operação, códigos HTTP | não: só chama funções como `repo.criar()` |
| `repositories/` | consultas SQL de cada entidade | **sim** (único lugar com SQL) |
| `database/` | conexão, criação do banco, tradução de erros | **sim** |

Os controllers usam `await` nas chamadas ao repositório, então trocar o SQLite por outro banco (inclusive um assíncrono, como o PostgreSQL) exige mexer **apenas** em `repositories/` e `database/`, sem alterar rotas, validações, controllers nem front-end.

## 7. Validações
1. **Na API** (`middlewares/validarMateria.js`, `validarAtividade.js`): obrigatoriedade, tipo, tamanho, valores permitidos de `status`, data real no formato `AAAA-MM-DD` (rejeita `2026-02-30`), `id` inteiro positivo e filtros de consulta. Erro de validação responde **422** com a lista de campos.
2. **No banco** (`schema.sql`): `NOT NULL`, `UNIQUE`, `CHECK` de tamanho e de `status`/data, `FOREIGN KEY`. Funciona como segunda barreira: mesmo que alguém grave direto no banco, dados inválidos são recusados.

## 8. Tratamento de erros de persistência
`server/database/traduzirErro.js` converte falhas do banco em respostas HTTP no mesmo formato de erro da API, sem vazar detalhes internos ao cliente (o detalhe técnico vai só para o log do servidor).

| Situação no banco | Resposta |
| :--- | :--- |
| Nome de matéria repetido (`UNIQUE`) | **409** `CONFLITO` |
| Atividade apontando para matéria inexistente (`FOREIGN KEY`) | **409** `INTEGRIDADE_REFERENCIAL` |
| Dado que viola `NOT NULL`/`CHECK` | **422** `VALIDACAO` |
| Banco ocupado/bloqueado | **503** `BANCO_OCUPADO` |
| Banco indisponível (arquivo, disco, conexão) | **503** `BANCO_INDISPONIVEL` |
| Outro erro de banco | **500** `ERRO_PERSISTENCIA` |

Se o banco não puder ser aberto ao iniciar, o servidor encerra com a mensagem `Não foi possível abrir o banco de dados: ...` em vez de subir quebrado.

## 9. Endpoints
| Método | Rota | Descrição | Sucesso | Erros |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/api/materias` | Lista matérias (`?busca=`) | 200 | 500, 503 |
| GET | `/api/materias/:id` | Consulta uma matéria | 200 | 400, 404 |
| POST | `/api/materias` | Cria matéria | 201 | 400, 409, 422 |
| PUT | `/api/materias/:id` | Substitui matéria | 200 | 400, 404, 409, 422 |
| PATCH | `/api/materias/:id` | Altera campos da matéria | 200 | 400, 404, 409, 422 |
| DELETE | `/api/materias/:id` | Exclui matéria **e suas atividades** | 204 | 400, 404 |
| GET | `/api/materias/:id/atividades` | Atividades de uma matéria | 200 | 400, 404 |
| POST | `/api/materias/:id/atividades` | Cria atividade na matéria | 201 | 400, 404, 422 |
| GET | `/api/atividades` | Lista (`?status=` e `?materiaId=`) | 200 | 400 |
| GET | `/api/atividades/:id` | Consulta uma atividade | 200 | 400, 404 |
| PUT | `/api/atividades/:id` | Substitui atividade | 200 | 400, 404, 422 |
| PATCH | `/api/atividades/:id` | Altera campos da atividade | 200 | 400, 404, 422 |
| DELETE | `/api/atividades/:id` | Exclui atividade | 204 | 400, 404 |

Formato de erro e códigos HTTP gerais: ver [`etapa-06.md`](etapa-06.md).

## 10. Exemplos de operações CRUD
Respostas obtidas rodando a API de verdade. Em cada exemplo aparece o SQL que o repositório executa.

**Criar matéria** — `INSERT INTO materias (nome, topico, descricao) VALUES (?, ?, ?)`
```bash
curl -X POST http://localhost:3000/api/materias -H "Content-Type: application/json" \
  -d '{"nome":"Banco de Dados","topico":"Projeto","descricao":"Modelagem relacional"}'
```
`201 Created` · `Location: /api/materias/3`
```json
{ "id": 3, "nome": "Banco de Dados", "topico": "Projeto", "descricao": "Modelagem relacional" }
```

**Criar atividade na matéria** — `INSERT INTO atividades (materia_id, titulo, descricao, status, data_limite) VALUES (?, ?, ?, ?, ?)`
```bash
curl -X POST http://localhost:3000/api/materias/3/atividades -H "Content-Type: application/json" \
  -d '{"titulo":"Modelar o diagrama ER","dataLimite":"2026-12-15"}'
```
`201 Created` · `Location: /api/atividades/4`
```json
{ "id": 4, "materiaId": 3, "titulo": "Modelar o diagrama ER", "descricao": "", "status": "pendente", "dataLimite": "2026-12-15" }
```

**Consultar** — `SELECT ... FROM atividades WHERE materia_id = ?`
```bash
curl http://localhost:3000/api/materias/3/atividades
```
`200 OK`
```json
[ { "id": 4, "materiaId": 3, "titulo": "Modelar o diagrama ER", "descricao": "", "status": "pendente", "dataLimite": "2026-12-15" } ]
```
Com filtros — `SELECT ... WHERE materia_id = ? AND status = ?`
```bash
curl "http://localhost:3000/api/atividades?status=pendente&materiaId=1"
```
```json
[ { "id": 1, "materiaId": 1, "titulo": "Revisar ordenação", "descricao": "Bubble, merge e quick sort.", "status": "pendente", "dataLimite": "2026-12-05" } ]
```

**Atualizar** — `UPDATE atividades SET titulo = ?, descricao = ?, status = ?, data_limite = ? WHERE id = ?`
```bash
curl -X PATCH http://localhost:3000/api/atividades/4 -H "Content-Type: application/json" -d '{"status":"concluida"}'
```
`200 OK`
```json
{ "id": 4, "materiaId": 3, "titulo": "Modelar o diagrama ER", "descricao": "", "status": "concluida", "dataLimite": "2026-12-15" }
```

**Excluir** — `DELETE FROM materias WHERE id = ?` (as atividades saem junto, por `ON DELETE CASCADE`)
```bash
curl -X DELETE http://localhost:3000/api/materias/3
```
`204 No Content`. Depois, `GET /api/atividades/4` responde:
`404 Not Found`
```json
{ "erro": { "codigo": "NAO_ENCONTRADO", "mensagem": "Atividade 4 não encontrada." } }
```

**Erros**
- Atividade inválida (`POST /api/materias/1/atividades` com `{"titulo":"","status":"feito","dataLimite":"2026-02-30"}`) → `422`:
```json
{ "erro": { "codigo": "VALIDACAO", "mensagem": "Os dados enviados são inválidos.", "detalhes": [
  { "campo": "titulo", "mensagem": "O campo não pode ficar vazio." },
  { "campo": "status", "mensagem": "Deve ser um destes valores: pendente, concluida." },
  { "campo": "dataLimite", "mensagem": "Use uma data válida no formato AAAA-MM-DD." } ] } }
```
- Matéria com nome repetido (`{"nome":"ALGORITMOS"}`) → `409`, garantido pelo índice único do banco:
```json
{ "erro": { "codigo": "CONFLITO", "mensagem": "Já existe uma matéria com esse nome." } }
```
- Atividade em matéria inexistente → `404` `NAO_ENCONTRADO`.

## 11. Comprovando a persistência
1. Suba o servidor, crie uma matéria e uma atividade (exemplos acima).
2. Pare o servidor (`Ctrl + C`) e suba de novo.
3. `GET /api/materias/3/atividades` ainda devolve a atividade criada. Os dados de exemplo **não** são recarregados.

O teste `test/persistencia.test.js` automatiza esse roteiro: sobe o servidor, grava, derruba o processo, sobe outra vez e confere os dados.

## 12. Testes
```bash
npm test      # ou: node --test "test/*.test.js"
```
29 testes: matérias, atividades, relacionamento e cascata, restrições do banco, erro de banco (503), persistência após reinício e falha ao abrir o banco. A coleção `docs/postman/my-study.postman_collection.json` cobre o mesmo CRUD (pasta **CRUD**) e os erros (pasta **Erros**).

## 13. Matriz de evidências
| Requisito | Evidência | Arquivo |
| :--- | :--- | :--- |
| 1. Utilizar um banco de dados | SQLite, arquivo `mystudy.db` | `server/database/connection.js` |
| 2. Duas entidades relacionadas | `materias` 1:N `atividades` (chave estrangeira) | `server/database/schema.sql` |
| 3. Criação, consulta, atualização, exclusão | CRUD completo das duas entidades | `repositories/`, `controllers/` |
| 4. Persistir entre reinicializações | teste que reinicia o servidor | `test/persistencia.test.js` |
| 5. Validações | na API (422) e no banco (`CHECK`, `UNIQUE`, `FK`) | `middlewares/validar*.js`, `schema.sql` |
| 6. Tratar erros de persistência | 409, 422, 503, 500 e falha ao iniciar | `database/traduzirErro.js`, `server/server.js` |
| 7. Evitar acoplamento API–banco | SQL só em `repositories/` e `database/` | seção 6 |
| Explicar a escolha | seção 1 | este documento |
| Entrega: modelo, entidades, relacionamentos, criação do banco, exemplos CRUD | seções 2, 3, 4, 5 e 10 | este documento |
