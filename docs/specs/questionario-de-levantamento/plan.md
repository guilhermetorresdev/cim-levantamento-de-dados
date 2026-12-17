# Plano — Questionário de levantamento

- App Next.js 16 no padrão de `docs/padroes/estrutura-de-app.md`, porta 3084.
- Conteúdo em `src/content/`, renderizado por um único componente cliente (`Questionario`).
- Rascunho em `localStorage`, uma chave por secretaria, lido com `useSyncExternalStore`.
- CSV gerado no cliente por função pura em `src/lib/csv.ts`; nada sai do navegador.
- Componentes de formulário e casca de `@shared/ui`; `noindex` por ser formulário interno.
- Risco: navegador compartilhado mantém o rascunho; mitigado pelo botão "Apagar respostas".
