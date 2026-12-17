# Plano — Questionário por planilha

- Rota `/planilha`, reutilizando o componente `Questionario`.
- `src/lib/xlsx.ts` lê o arquivo com `fflate` + `DOMParser` (células e validações de lista).
- `.xls` e `.xlsb` são lidos com SheetJS 0.20.3 (tarball oficial), carregado sob demanda por `src/lib/excel.ts`.
- `src/lib/gerar.ts` converte abas em `Secretaria`; o cabeçalho é a linha mais cheia entre as 15 primeiras.
- `POST /api/planilhas` valida e grava no bucket R2 `PLANILHAS`; o rascunho das respostas fica em `localStorage`.
- Antes do primeiro deploy: criar os buckets `portal-relatorios-planilhas` e `portal-relatorios-planilhas-xyz`.
- Risco: coluna de resposta preenchida em parte, sem "?" no título e sem lista suspensa, é tratada como descrição.
