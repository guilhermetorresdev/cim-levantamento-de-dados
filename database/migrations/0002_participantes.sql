-- Secretarias que devem responder, cadastradas no painel. `slug` vazio = ainda sem questionário.
CREATE TABLE participantes (
  nome TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL DEFAULT ''
);
