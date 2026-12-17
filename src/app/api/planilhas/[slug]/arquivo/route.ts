import { abrirArquivo } from '@/lib/planilhas'

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const arquivo = await abrirArquivo((await params).slug)
  if (!arquivo) return new Response('Planilha não encontrada.', { status: 404 })
  return new Response(arquivo.corpo, {
    headers: {
      // Arquivo enviado por terceiros: sempre download, nunca renderizado nesta origem.
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(arquivo.nome).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
