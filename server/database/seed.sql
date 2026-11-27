-- Dados de exemplo, carregados apenas quando o banco é criado.
INSERT INTO materias (id, nome, topico, descricao) VALUES
  (1, 'Algoritmos',            'Prova',    'Revisar ordenação e complexidade.'),
  (2, 'Redes de Computadores', 'Trabalho', 'Modelo OSI e TCP/IP.');

INSERT INTO atividades (materia_id, titulo, descricao, status, data_limite) VALUES
  (1, 'Revisar ordenação',      'Bubble, merge e quick sort.', 'pendente',  '2026-12-05'),
  (1, 'Lista de exercícios 3',  '',                            'concluida', NULL),
  (2, 'Resumo do modelo OSI',   'Sete camadas com exemplos.',  'pendente',  '2026-12-10');
