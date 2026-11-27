-- Modelo do banco do My Study (SQLite).
-- Relacionamento: uma MATÉRIA possui várias ATIVIDADES (1:N).

CREATE TABLE IF NOT EXISTS materias (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nome       TEXT    NOT NULL COLLATE NOCASE UNIQUE
                     CHECK (length(nome) BETWEEN 1 AND 100),
  topico     TEXT    NOT NULL DEFAULT '' CHECK (length(topico) <= 50),
  descricao  TEXT    NOT NULL DEFAULT '' CHECK (length(descricao) <= 500)
);

CREATE TABLE IF NOT EXISTS atividades (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  materia_id   INTEGER NOT NULL
                       REFERENCES materias(id) ON DELETE CASCADE,
  titulo       TEXT    NOT NULL CHECK (length(titulo) BETWEEN 1 AND 120),
  descricao    TEXT    NOT NULL DEFAULT '' CHECK (length(descricao) <= 500),
  status       TEXT    NOT NULL DEFAULT 'pendente'
                       CHECK (status IN ('pendente', 'concluida')),
  data_limite  TEXT    CHECK (data_limite IS NULL
                              OR data_limite GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);

CREATE INDEX IF NOT EXISTS idx_atividades_materia ON atividades (materia_id);
