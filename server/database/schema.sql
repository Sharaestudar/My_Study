-- Modelo do banco do My Study (SQLite).
-- Relacionamentos:
--   USUARIOS 1:N MATERIAS (usuario_id opcional para compatibilidade com rotas públicas/testes)
--   MATERIAS 1:N ATIVIDADES (ON DELETE CASCADE)

CREATE TABLE IF NOT EXISTS usuarios (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nome       TEXT    NOT NULL CHECK (length(nome) BETWEEN 2 AND 100),
  email      TEXT    NOT NULL COLLATE NOCASE UNIQUE
                     CHECK (length(email) BETWEEN 5 AND 150 AND instr(email, '@') > 1),
  senha_hash TEXT    NOT NULL,
  criado_em  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS materias (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NULL
                     REFERENCES usuarios(id) ON DELETE CASCADE,
  nome       TEXT    NOT NULL COLLATE NOCASE
                     CHECK (length(nome) BETWEEN 1 AND 100),
  topico     TEXT    NOT NULL DEFAULT '' CHECK (length(topico) <= 50),
  descricao  TEXT    NOT NULL DEFAULT '' CHECK (length(descricao) <= 500)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_materias_nome_publico
  ON materias (nome COLLATE NOCASE) WHERE usuario_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_materias_nome_usuario
  ON materias (usuario_id, nome COLLATE NOCASE) WHERE usuario_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_materias_usuario ON materias (usuario_id);

CREATE TABLE IF NOT EXISTS atividades (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  materia_id   INTEGER NOT NULL
                       REFERENCES materias(id) ON DELETE CASCADE,
  titulo       TEXT    NOT NULL CHECK (length(titulo) BETWEEN 1 AND 120),
  descricao    TEXT    NOT NULL DEFAULT '' CHECK (length(descricao) <= 500),
  status       TEXT    NOT NULL DEFAULT 'pendente'
                       CHECK (status IN ('pendente', 'concluida')),
  data_limite  TEXT    CHECK (data_limite IS NULL
                              OR data_limite GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  horario      TEXT    CHECK (horario IS NULL
                              OR horario GLOB '[0-9][0-9]:[0-9][0-9]')
);

CREATE INDEX IF NOT EXISTS idx_atividades_materia ON atividades (materia_id);
