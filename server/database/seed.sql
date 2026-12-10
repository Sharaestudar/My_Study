-- Dados de exemplo, carregados apenas quando o banco é criado.
INSERT INTO usuarios (id, nome, email, senha_hash) VALUES
  (1, 'Estudante Demo', 'estudante@mystudy.com', 'a1b2c3d4e5f60718293a4b5c6d7e8f90:e4321fc2d234e5211302177763119d110d185a7afbe0880872f34ec130e5bf3bb775e33a4a6304c647fcc07816c70c91ea3cde14d78a4a0c5ee0fa231ba80416');

INSERT INTO materias (id, usuario_id, nome, topico, descricao) VALUES
  (1, NULL, 'Algoritmos',            'Prova',    'Revisar ordenação e complexidade.'),
  (2, NULL, 'Redes de Computadores', 'Trabalho', 'Modelo OSI e TCP/IP.');

INSERT INTO atividades (materia_id, titulo, descricao, status, data_limite, horario) VALUES
  (1, 'Revisar ordenação',      'Bubble, merge e quick sort.', 'pendente',  '2026-12-05', NULL),
  (1, 'Lista de exercícios 3',  '',                            'concluida', NULL,         NULL),
  (2, 'Resumo do modelo OSI',   'Sete camadas com exemplos.',  'pendente',  '2026-12-10', NULL);

-- Matérias e atividades iniciais da conta de demonstração (estudante@mystudy.com / 12345678)
INSERT INTO materias (id, usuario_id, nome, topico, descricao) VALUES
  (3, 1, 'Algoritmos e Estruturas de Dados', 'Prova P1', 'Árvores, grafos e análise assintótica.'),
  (4, 1, 'Sistemas Operacionais',            'Projeto',  'Threads, semáforos e escalonamento.');

INSERT INTO atividades (materia_id, titulo, descricao, status, data_limite, horario) VALUES
  (3, 'Implementar busca em largura (BFS)', 'Usar fila circular e lista de adjacência.', 'pendente',  date('now'), '14:00'),
  (3, 'Resolver lista de complexidade',     'Notação Big-O e recorrências.',            'concluida', date('now', '-1 day'), '10:00'),
  (4, 'Simulador de mutex e threads',       'Sincronização em C com pthreads.',         'pendente',  date('now', '+2 days'), '16:00');
