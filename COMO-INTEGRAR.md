# Como integrar ao CIM

Portal para as secretarias informarem **quais dados têm** para o CIM: se o dado existe, onde está e com
quem falar. Ele não coleta o dado em si e não grava nada no CIM; a saída é o painel e o CSV.

Ainda não foi publicado. Foi desenvolvido e testado em localhost.

## O que tem

| Rota | Quem usa | O que faz |
|---|---|---|
| `/` | secretarias | escolhe o questionário |
| `/esportes`, `/planilha-<id>` | secretarias | responde uma pergunta por vez e envia |
| `/painel` | equipe, com senha | quem respondeu, quem falta, export em CSV, renomear e tirar planilha do site |
| `/planilha` | equipe, com senha | cria um questionário a partir de um Excel |

## Do que depende

Este repositório é a pasta `apps/relatorios` do monorepo `web-portais`. **Não roda sozinho**: usa de fora

- `@shared/ui`, `@shared/theme`, `@shared/testing` (e `@prefeitura-betim/portais-ui`), workspaces do monorepo;
- `../../security-headers.mjs`, na raiz do monorepo (importado em `next.config.ts`);
- as dependências instaladas pelo `yarn` na raiz. Além do usual, o app usa `fflate` e `xlsx` (SheetJS, via
  tarball em `package.json`), então o `yarn.lock` vai mudar.

Fora do `web-portais`, é preciso trocar os componentes de `@shared/*` pelos equivalentes do projeto de destino.
O app assume Next.js 16 em Cloudflare Workers (OpenNext), com R2 e D1.

## Rodar em localhost (dentro do web-portais)

1. Copie o conteúdo deste repositório para `apps/relatorios/` (sem o `.git`).
2. Na raiz do monorepo: `yarn install`.
3. Crie `apps/relatorios/.dev.vars` com uma linha: `PAINEL_SENHA=escolha-uma-senha` (mínimo 8 caracteres).
4. Crie o banco local, de dentro de `apps/relatorios`:
   `yarn wrangler d1 migrations apply portal-relatorios-respostas --local`
5. `yarn workspace portal-relatorios dev` e abra http://localhost:3084.

Conferências: `yarn workspace portal-relatorios test`, `typecheck`, `lint`, `build`.

## Publicar

- [ ] Criar os buckets R2 `portal-relatorios-planilhas` e `portal-relatorios-planilhas-xyz`
- [ ] Criar os bancos D1 `portal-relatorios-respostas` e `portal-relatorios-respostas-xyz`
- [ ] Trocar os dois `database_id` provisórios em `wrangler.jsonc`
- [ ] Rodar as migrações de `database/migrations/` nos dois bancos
- [ ] `wrangler secret put PAINEL_SENHA` (e de novo com `--env xyz`)
- [ ] Conferir `account_id`, rotas e `NEXT_PUBLIC_SITE_URL` para o endereço de destino
- [ ] Testar no ambiente publicado: enviar uma resposta, ver no painel, subir uma planilha

## Pontos para revisar

1. **O painel usa uma senha única**, sem usuários individuais nem registro de acesso. É provisório. O
   `AGENTS.md` do monorepo manda backoffice para o `web-gestao`.
2. **As respostas têm nome e telefone de servidores.** São apagadas 2 anos após o recebimento, na próxima vez
   que alguém envia ou abre o painel (não há cron).
3. **O limitador `LIMITE_ENVIO_IP`** (20 por minuto por IP) vale para o envio das respostas e para o login do
   painel. Muita gente atrás do mesmo IP da Prefeitura pode esbarrar nele.
4. **Planilha salva fica pública**: qualquer visitante vê as perguntas e baixa o arquivo original. "Tirar do
   site" oculta, não apaga.
5. **A leitura do Excel é heurística.** Há uma prévia antes de salvar. Uma coluna de resposta já preenchida em
   parte, sem "?" no título e sem lista suspensa, é lida como descrição.
6. **Não há integração automática com o CIM.** O ponto de partida é `GET /painel/exportar` (CSV, exige sessão).
