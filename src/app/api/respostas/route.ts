import { getCloudflareContext } from '@opennextjs/cloudflare'
import { SECRETARIAS } from '@/content/secretarias'
import { EnvioInvalido, lerEnvio, tabelaParaGravar } from '@/lib/envio'
import { buscarPlanilha } from '@/lib/planilhas'

// Rota só de escrita: não existe leitura pública das respostas, que têm nome e telefone.

type Limitador = { limit(opcoes: { key: string }): Promise<{ success: boolean }> }
type Banco = {
  prepare(sql: string): { run(): Promise<unknown>; bind(...valores: string[]): { first<T>(): Promise<T | null> } }
}

const TAMANHO_MAXIMO = 512 * 1024
const INDISPONIVEL = 'Não consegui enviar agora. Tente de novo em alguns minutos, ou baixe o Excel.'
const erro = (mensagem: string, status: number) => Response.json({ erro: mensagem }, { status })

async function lerCorpo(request: Request): Promise<string | null> {
  const leitor = request.body?.getReader()
  if (!leitor) return ''
  const decodificador = new TextDecoder()
  let texto = ''
  let tamanho = 0
  while (true) {
    const { done, value } = await leitor.read()
    if (done) return texto + decodificador.decode()
    tamanho += value.byteLength
    if (tamanho > TAMANHO_MAXIMO) {
      await leitor.cancel()
      return null
    }
    texto += decodificador.decode(value, { stream: true })
  }
}

export async function POST(request: Request) {
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return erro('Envie as respostas pelo portal.', 403)
  if ((request.headers.get('content-type') ?? '').split(';')[0] !== 'application/json') {
    return erro('Envie as respostas em formato JSON.', 415)
  }
  try {
    const { env } = await getCloudflareContext({ async: true })
    const { RESPOSTAS_DB, LIMITE_ENVIO_IP } = env as unknown as { RESPOSTAS_DB?: Banco; LIMITE_ENVIO_IP?: Limitador }
    // Falha fechado: sem banco ou sem o limitador, ninguém envia.
    if (!RESPOSTAS_DB || !LIMITE_ENVIO_IP) throw new Error('binding RESPOSTAS_DB ou LIMITE_ENVIO_IP ausente')
    const { success } = await LIMITE_ENVIO_IP.limit({ key: request.headers.get('cf-connecting-ip') ?? 'sem-ip' })
    if (!success) return erro('Muitos envios em sequência. Aguarde um minuto e tente de novo.', 429)

    const texto = await lerCorpo(request)
    if (texto === null) return erro('As respostas ficaram grandes demais para enviar. Baixe o Excel.', 413)
    let bruto: unknown
    try {
      bruto = JSON.parse(texto)
    } catch {
      return erro('Confira as respostas e tente de novo.', 400)
    }
    const envio = lerEnvio(bruto)
    const secretaria = SECRETARIAS.find((s) => s.slug === envio.slug) ?? (await buscarPlanilha(envio.slug))
    if (!secretaria) return erro('Esse questionário não existe mais.', 404)
    const tabela = tabelaParaGravar(secretaria, envio.respostas)

    // Repetir o mesmo protocolo (conexão caiu depois de gravar) atualiza a linha em vez de duplicar.
    await RESPOSTAS_DB.prepare(
      `INSERT INTO respostas (protocolo, slug, secretaria, nome, contato, tabela)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (protocolo) DO UPDATE SET nome = excluded.nome, contato = excluded.contato, tabela = excluded.tabela
       WHERE respostas.slug = excluded.slug
       RETURNING protocolo`,
    ).bind(envio.protocolo, secretaria.slug, secretaria.nome, envio.nome, envio.contato, JSON.stringify(tabela)).first()
    try {
      await RESPOSTAS_DB.prepare("DELETE FROM respostas WHERE recebida_em < datetime('now', '-2 years')").run()
    } catch {
      // O envio já está gravado: falha na limpeza não vira erro para quem respondeu.
      console.error('[relatorios envio] não foi possível apagar as respostas vencidas')
    }
    return Response.json({ ok: true }, { status: 201 })
  } catch (e) {
    if (e instanceof EnvioInvalido) return erro(e.message, 400)
    console.error('[relatorios envio] não foi possível gravar as respostas', e instanceof Error ? e.message : '')
    return erro(INDISPONIVEL, 503)
  }
}
