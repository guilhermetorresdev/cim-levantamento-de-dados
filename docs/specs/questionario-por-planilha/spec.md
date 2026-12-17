# Spec — Questionário gerado a partir de planilha anexada

- **Status:** rascunho
- **Roadmap:** [relatorios](../../ROADMAP.md)
- **App/pacote:** `apps/relatorios` · **Depende de:** [questionario-de-levantamento](../questionario-de-levantamento/spec.md)

## Contexto

Cada levantamento chega como uma planilha diferente. Hoje um questionário novo exige transcrever
a planilha em código.

## Requisitos

- R1. A pessoa anexa um arquivo do Excel (`.xlsx`, `.xls`, `.xlsm` ou `.xlsb`) e recebe o questionário correspondente, no mesmo formato de telas.
- R2. Cada linha da tabela vira uma pergunta; colunas preenchidas são descrição e colunas em branco são resposta.
- R7. O cabeçalho é a linha mais cheia do início da aba; linha com uma célula só é título de seção (tema); tema
  mesclado vale para as linhas de baixo; coluna com "?" ou lista suspensa é de resposta mesmo preenchida em parte.
- R8. Antes de salvar, a equipe pode conferir as perguntas geradas.
- R3. Listas suspensas de `.xlsx` e `.xlsm` viram as opções de resposta.
- R4. O arquivo é lido no navegador; nada é enviado antes de a pessoa confirmar em “Salvar no site”.
- R5. Ao salvar, o arquivo e o questionário ficam no servidor (R2) e viram um item público do menu
  Secretarias. Só salva quem está logado no `/painel` (conferido no servidor); a tela avisa que o
  conteúdo fica público. As respostas continuam só no navegador.

- R6. No `/painel`, quem tem a senha pode tirar uma planilha do site e colocá-la de volta. Fora do site, ela
  some do menu e o questionário e o download respondem 404.

- R9. No `/painel`, quem tem a senha pode mudar o nome de uma planilha salva; o endereço dela não muda.

## Critérios de aceite

1. Uma planilha no formato do levantamento de Esportes gera uma pergunta por linha das duas tabelas.
2. Abas sem coluna para responder (instruções, resumo) não geram perguntas.
3. Arquivo inválido ou sem perguntas mostra uma mensagem e mantém a pessoa na tela de anexar.
4. Depois de salvar, o questionário aparece no menu e na home, inclusive em outro navegador, e o arquivo original pode ser baixado.

## Fora de escopo

- `.ods`, `.csv` e listas suspensas de `.xls` e `.xlsb`.
- Devolver o `.xlsx` original preenchido.
- Editar ou apagar definitivamente pelo site uma planilha salva, moderação prévia e limite de envios.
