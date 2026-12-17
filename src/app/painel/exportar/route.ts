import { csvDaTabela, juntarTabelas } from '@/lib/csv'
import { estaLogado, listarRecebidas, quando } from '@/lib/painel'

export async function GET() {
  if (!(await estaLogado())) return new Response('Entre no painel para baixar.', { status: 401 })
  const recebidas = await listarRecebidas()
  const tabela = juntarTabelas(
    ['Secretaria', 'Respondido por', 'Contato', 'Enviado em'],
    recebidas.map((r) => ({ antes: [r.secretaria, r.nome, r.contato, quando(r.recebida_em)], tabela: r.tabela })),
  )
  return new Response(csvDaTabela(tabela), {
    headers: {
      'Content-Type': 'text/csv;charset=utf-8',
      'Content-Disposition': 'attachment; filename="respostas-todas.csv"',
      'Cache-Control': 'no-store',
    },
  })
}
