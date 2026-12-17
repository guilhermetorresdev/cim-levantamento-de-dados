# Spec — Questionário de levantamento de dados das secretarias

- **Status:** rascunho
- **Roadmap:** [relatorios](../../ROADMAP.md)
- **App/pacote:** `apps/relatorios`

## Contexto

A Fundação Beta levanta, por planilha, quais dados cada secretaria tem para o CIM (primeira:
Esportes, versão de 30/11/2026). A planilha tem muitas colunas e é difícil de preencher.

## Requisitos

- R1. A home lista as secretarias com questionário.
- R2. Uma pergunta por tela, com opções em botões grandes. Só se avança depois de responder; "Não" e
  "Não sei" contam como resposta.
- R3. Os campos de detalhe de um dado só aparecem quando a resposta é Sim ou Parcial.
- R4. O rascunho fica no navegador da pessoa e pode ser apagado por ela. Havendo respostas salvas, a tela
  inicial mostra o andamento e oferece continuar da primeira pergunta sem resposta ou começar de novo.
- R5. No fim, a pessoa revisa e baixa as respostas preenchidas em Excel (`.xlsx`) ou em CSV.
- R7. Ao responder "Não sei", aparece um campo opcional de observações pedindo um telefone ou outro
  contato de quem tenha o dado. O contato sai no Excel e no CSV só enquanto a resposta for "Não sei".
- R8. No fim, a pessoa informa o nome (e, se quiser, um contato) e envia as respostas, que são gravadas no D1
  `RESPOSTAS_DB`. A leitura é só em `/painel`, protegido por uma senha única (segredo `PAINEL_SENHA`); sem senha configurada, o painel fica fechado.
- R9. Recarregar e reenviar não duplica o envio; mudar uma resposta depois de enviar atualiza o mesmo registro.
- R10. O painel mostra quais questionários ainda não têm resposta, com o link de cada um, e baixa todos os envios
  num CSV só.
- R11. No painel, a equipe cadastra as secretarias participantes e liga cada uma a um questionário, para ver quem falta.
- R12. Os envios são apagados 2 anos depois do recebimento, e a tela de envio avisa.
- R6. As perguntas são conteúdo versionado; secretaria nova não exige tela nova.

## Critérios de aceite

1. `/esportes` apresenta os itens ES-01 a ES-07 e I-01 da planilha.
2. Recarregar a página preserva o que foi respondido.
3. O CSV tem uma linha por item e neutraliza valores iniciados por `=`, `+`, `-` ou `@`.
4. Responder "Não" ou "Não sei" não exporta detalhes preenchidos antes.

## Fora de escopo

- Usuários individuais e perfis de acesso. O painel com senha única é provisório; o definitivo pertence ao `web-gestao`.
- Gerar o `.xlsx` original. Importar planilha está em [questionario-por-planilha](../questionario-por-planilha/spec.md).

## Questões em aberto

- Quais secretarias participam (a lista é cadastrada no painel).
- Se o app fica neste repositório ou vai para o de gestão antes de ser publicado.
