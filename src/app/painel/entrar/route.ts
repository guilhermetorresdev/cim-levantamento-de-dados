import { COOKIE, DURACAO_S, criarSessao, senhaDoPainel, tentarEntrar } from '@/lib/painel'

const voltar = (destino: string, cookie?: string) =>
  new Response(null, { status: 303, headers: { Location: destino, 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) } })

export async function POST(request: Request) {
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return new Response(null, { status: 403 })
  const form = await request.formData().catch(() => null)
  const resultado = await tentarEntrar(String(form?.get('senha') ?? ''), request.headers.get('cf-connecting-ip') ?? 'sem-ip')
  const senha = await senhaDoPainel()
  if (resultado !== 'ok' || !senha) return voltar(`/painel?erro=${resultado}`)
  const seguro = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return voltar('/painel', `${COOKIE}=${await criarSessao(senha)}; Path=/; Max-Age=${DURACAO_S}; HttpOnly; SameSite=Strict${seguro}`)
}
