import { estaLogado } from '@/lib/painel'
import { PlanilhaInvalida, definirVisibilidade, renomear, validarNome } from '@/lib/planilhas'

export async function POST(request: Request) {
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return new Response(null, { status: 403 })
  if (!(await estaLogado())) return new Response('Entre no painel para fazer isso.', { status: 401 })
  const form = await request.formData().catch(() => null)
  const slug = String(form?.get('slug') ?? '')
  const acao = form?.get('acao')

  let achou: boolean
  if (acao === 'ocultar' || acao === 'mostrar') {
    achou = await definirVisibilidade(slug, acao === 'mostrar')
  } else if (acao === 'renomear') {
    try {
      achou = await renomear(slug, validarNome(form?.get('nome')))
    } catch (e) {
      if (e instanceof PlanilhaInvalida) return new Response(e.message, { status: 400 })
      throw e
    }
  } else {
    return new Response('Ação inválida.', { status: 400 })
  }
  if (!achou) return new Response('Planilha não encontrada.', { status: 404 })
  return new Response(null, { status: 303, headers: { Location: '/painel#planilhas', 'Cache-Control': 'no-store' } })
}
