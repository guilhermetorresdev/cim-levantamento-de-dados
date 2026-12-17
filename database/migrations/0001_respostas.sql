CREATE TABLE respostas (
  protocolo TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL,
  secretaria TEXT NOT NULL,
  nome TEXT NOT NULL,
  contato TEXT NOT NULL,
  -- Cabeçalho e uma linha por pergunta: o mesmo conteúdo do Excel baixado.
  tabela TEXT NOT NULL CHECK (json_valid(tabela)),
  recebida_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX respostas_por_data ON respostas (recebida_em);
