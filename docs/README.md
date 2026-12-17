# Levantamento de dados (`portal-relatorios`)

Questionário das secretarias para o CIM: uma pergunta por tela, rascunho salvo no navegador e
respostas baixadas em CSV no fim. Sem login; as planilhas anexadas ficam em um bucket R2 (`PLANILHAS`) e as respostas enviadas, em um D1
(`RESPOSTAS_DB`, migrações em `database/migrations/`).

## Rotas

- `/`: escolha da secretaria.
- `/<secretaria>`: questionário (hoje: `/esportes`).
- `/painel`: respostas recebidas, com senha (`PAINEL_SENHA`; em localhost, no `.dev.vars`).
- `/planilha`: anexa um arquivo do Excel, gera o questionário e o salva no site (exige login do painel).
- `/planilha-<id>`: questionário de uma planilha salva; aparece no menu Secretarias.

## Nova secretaria

Crie um arquivo em `src/content/` no formato de `esportes.ts` e inclua em `secretarias.ts`.

## Índice

- [ROADMAP](ROADMAP.md)
- [Spec: questionário de levantamento](specs/questionario-de-levantamento/spec.md)
- [Spec: questionário por planilha](specs/questionario-por-planilha/spec.md)
