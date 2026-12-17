import { csvDaTabela } from '@/lib/csv'
import { buscarRecebida, estaLogado } from '@/lib/painel'

export async function GET(_request: Request, { params }: { params: Promise<{ protocolo: string }> }) {
  if (!(await estaLogado())) return new Response('Entre no painel para baixar.', { status: 401 })
  const recebida = await buscarRecebida((await params).protocolo)
  if (!recebida) return new Response('Resposta não encontrada.', { status: 404 })
  return new Response(csvDaTabela(recebida.tabela), {
    headers: {
      'Content-Type': 'text/csv;charset=utf-8',
      'Content-Disposition': `attachment; filename="respostas-${recebida.protocolo}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}
