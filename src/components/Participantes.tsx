import { Button, Card } from '@shared/ui'
import type { Participante } from '@/lib/participantes'
import type { Situacao } from '@/lib/painel'

type Props = {
  participantes: Participante[]
  questionarios: { slug: string; nome: string }[]
  situacoes: Situacao[]
}

const acao = '/painel/secretarias'

export default function Participantes({ participantes, questionarios, situacoes }: Props) {
  const estado = (p: Participante) => {
    if (!questionarios.some((q) => q.slug === p.slug)) return { ordem: 0, texto: 'Ainda sem questionário' }
    if (!situacoes.some((s) => s.slug === p.slug)) return { ordem: 1, texto: 'Ainda não respondeu' }
    return { ordem: 2, texto: '✓ Respondeu' }
  }
  const linhas = participantes.map((p) => ({ ...p, ...estado(p) })).sort((a, b) => a.ordem - b.ordem)
  const faltam = linhas.filter((l) => l.ordem < 2).length

  return (
    <section id="secretarias" className="space-y-4">
      <h2 className="text-2xl font-bold text-betim-gray-800">
        Secretarias participantes
        {linhas.length > 0 && ` (${faltam === 0 ? 'todas responderam' : faltam === 1 ? 'falta 1' : `faltam ${faltam}`})`}
      </h2>
      {linhas.map((l) => (
        <Card key={l.nome} className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-lg font-bold text-betim-gray-800">{l.nome}</p>
              <p className="text-base text-betim-gray-700">{l.texto}</p>
            </div>
            <form method="post" action={acao}>
              <input type="hidden" name="acao" value="remover" />
              <input type="hidden" name="nome" value={l.nome} />
              <Button type="submit" variant="ghost" aria-label={`Tirar ${l.nome} da lista`}>Tirar da lista</Button>
            </form>
          </div>
          <form method="post" action={acao} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="acao" value="vincular" />
            <input type="hidden" name="nome" value={l.nome} />
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-base text-betim-gray-700">
              Questionário dela
              <select key={l.slug} name="slug" defaultValue={l.slug} className="min-h-11 w-full rounded-kit border border-betim-gray-200 bg-white px-3">
                <option value="">Nenhum</option>
                {questionarios.map((q) => (
                  <option key={q.slug} value={q.slug}>{q.nome}</option>
                ))}
              </select>
            </label>
            <Button type="submit" variant="outline">Salvar</Button>
          </form>
        </Card>
      ))}
      <details open={linhas.length === 0}>
        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-portal-accent-text">Adicionar secretarias</summary>
        <form method="post" action={acao} className="mt-2 space-y-3">
          <input type="hidden" name="acao" value="adicionar" />
          <label className="flex flex-col gap-1 text-base text-betim-gray-700">
            Cole a lista, um nome por linha
            <textarea name="lista" rows={5} required className="w-full rounded-kit border border-betim-gray-200 bg-white p-3" />
          </label>
          <Button type="submit">Adicionar</Button>
        </form>
      </details>
    </section>
  )
}
