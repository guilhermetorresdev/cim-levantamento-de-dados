import { estaLogado } from '@/lib/painel'
import { adicionar, nomesDaLista, remover, vincular } from '@/lib/participantes'

export async function POST(request: Request) {
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return new Response(null, { status: 403 })
  if (!(await estaLogado())) return new Response('Entre no painel para fazer isso.', { status: 401 })
  const form = await request.formData().catch(() => null)
  const campo = (nome: string) => String(form?.get(nome) ?? '')
  switch (campo('acao')) {
    case 'adicionar':
      await adicionar(nomesDaLista(campo('lista')))
      break
    case 'vincular':
      await vincular(campo('nome'), campo('slug'))
      break
    case 'remover':
      await remover(campo('nome'))
      break
    default:
      return new Response('Ação inválida.', { status: 400 })
  }
  return new Response(null, { status: 303, headers: { Location: '/painel#secretarias', 'Cache-Control': 'no-store' } })
}
