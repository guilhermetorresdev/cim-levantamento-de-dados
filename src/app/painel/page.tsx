import { AlertBox, Button, Card, TextField } from '@shared/ui'
import Link from 'next/link'
import CopiarLink from '@/components/CopiarLink'
import Participantes from '@/components/Participantes'
import { listarParticipantes } from '@/lib/participantes'
import { SECRETARIAS } from '@/content/secretarias'
import { estaLogado, listarRecebidas, quando, situacaoPorQuestionario } from '@/lib/painel'
import { listarTodas } from '@/lib/planilhas'

const ERROS: Record<string, string> = {
  errada: 'Senha incorreta.',
  muitas: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
  fechado: 'O painel está sem senha configurada. Defina PAINEL_SENHA com pelo menos 8 caracteres.',
}

export default async function Painel({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  if (!(await estaLogado())) {
    const { erro } = await searchParams
    return (
      <div className="mx-auto w-full max-w-md px-4 py-12">
        <Card className="p-6 sm:p-10">
          <form method="post" action="/painel/entrar" className="space-y-6">
            <h1 className="text-center text-3xl font-bold text-betim-gray-800">Painel de respostas</h1>
            <TextField label="Senha" name="senha" type="password" autoComplete="current-password" required />
            {erro && ERROS[erro] && (
              <div role="alert">
                <AlertBox variant="warning">{ERROS[erro]}</AlertBox>
              </div>
            )}
            <Button type="submit" className="min-h-14 w-full text-lg">Entrar</Button>
          </form>
        </Card>
      </div>
    )
  }

  const [recebidas, planilhas, situacoes, participantes] = await Promise.all([listarRecebidas(), listarTodas(), situacaoPorQuestionario(), listarParticipantes()])
  const questionarios = [...SECRETARIAS, ...planilhas.filter((x) => !x.oculta)]
    .map(({ slug, nome }) => ({ slug, nome, situacao: situacoes.find((s) => s.slug === slug) }))
    // Quem falta vem primeiro: é de quem é preciso cobrar.
    .sort((a, b) => Number(!!a.situacao) - Number(!!b.situacao))
  const faltam = questionarios.filter((q) => !q.situacao).length
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-betim-gray-800">Respostas recebidas</h1>
        <form method="post" action="/painel/sair">
          <Button type="submit" variant="outline">Sair</Button>
        </form>
      </div>
      <Participantes participantes={participantes} questionarios={questionarios.map(({ slug, nome }) => ({ slug, nome }))} situacoes={situacoes} />
      <section className="space-y-4 border-t-2 border-betim-gray-200 pt-8">
        <h2 className="text-2xl font-bold text-betim-gray-800">
          {faltam === 0 ? 'Todos os questionários têm resposta' : faltam === 1 ? 'Falta 1 questionário' : `Faltam ${faltam} questionários`}
        </h2>
        {questionarios.map((q) => (
          <Card key={q.slug} className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="text-lg font-bold text-betim-gray-800">{q.nome}</p>
              <p className="text-base text-betim-gray-700">
                {q.situacao
                  ? `✓ ${q.situacao.envios === 1 ? '1 envio' : `${q.situacao.envios} envios`} · último em ${quando(q.situacao.ultimo)}`
                  : 'Ainda não respondeu'}
              </p>
            </div>
            <CopiarLink caminho={`/${q.slug}`} />
          </Card>
        ))}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-betim-gray-200 pt-8">
        <h2 className="text-2xl font-bold text-betim-gray-800">Envios</h2>
        {recebidas.length > 0 && (
          <a href="/painel/exportar" download className="flex min-h-11 items-center font-semibold text-portal-accent-text underline">
            Baixar tudo em CSV
          </a>
        )}
      </div>
      {recebidas.length === 0 && <p className="text-lg text-betim-gray-700">Ninguém enviou respostas ainda.</p>}
      {recebidas.map((r) => (
        <Card key={r.protocolo} className="space-y-4 p-5">
          <div>
            <h2 className="text-xl font-bold text-betim-gray-800">{r.secretaria}</h2>
            <p className="text-base text-betim-gray-700">
              {r.nome}{r.contato && ` · ${r.contato}`} · {quando(r.recebida_em)}
            </p>
          </div>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-semibold text-portal-accent-text">Ver respostas</summary>
            <dl className="mt-2 space-y-4">
              {r.tabela.slice(1).map((linha, i) => (
                <div key={i} className="border-t border-betim-gray-200 pt-3">
                  <dt className="text-base text-betim-gray-700">{linha[2]}</dt>
                  {r.tabela[0].slice(3).map((coluna, c) =>
                    linha[c + 3] ? (
                      <dd key={c} className="mt-1 text-betim-gray-800">
                        <strong>{coluna}:</strong> {linha[c + 3]}
                      </dd>
                    ) : null,
                  )}
                </div>
              ))}
            </dl>
          </details>
          <a href={`/painel/exportar/${r.protocolo}`} download className="flex min-h-11 items-center font-semibold text-portal-accent-text underline">
            Baixar em CSV
          </a>
        </Card>
      ))}
      <section id="planilhas" className="space-y-4 border-t-2 border-betim-gray-200 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold text-betim-gray-800">Planilhas no site</h2>
          <Link href="/planilha" className="flex min-h-11 items-center font-semibold text-portal-accent-text underline">
            Adicionar planilha
          </Link>
        </div>
        <p className="text-base text-betim-gray-700">
          Tirar do site remove do menu e bloqueia o questionário e o download. Nada é apagado, dá para colocar de volta.
        </p>
        {planilhas.length === 0 && <p className="text-lg text-betim-gray-700">Ninguém adicionou planilha ainda.</p>}
        {planilhas.map((x) => (
          <Card key={x.slug} className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="text-lg font-bold text-betim-gray-800">{x.nome}</p>
              <p className="text-base text-betim-gray-700">{x.oculta ? 'Fora do site' : 'No ar'}</p>
            </div>
            <form method="post" action="/painel/planilhas">
              <input type="hidden" name="slug" value={x.slug} />
              <input type="hidden" name="acao" value={x.oculta ? 'mostrar' : 'ocultar'} />
              <Button type="submit" variant="outline">{x.oculta ? 'Colocar de volta' : 'Tirar do site'}</Button>
            </form>
            <details className="w-full">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-portal-accent-text">Mudar o nome</summary>
              <form method="post" action="/painel/planilhas" className="mt-2 space-y-3">
                <input type="hidden" name="slug" value={x.slug} />
                <input type="hidden" name="acao" value="renomear" />
                <TextField key={x.nome} label="Nome que aparece no site" name="nome" defaultValue={x.nome} maxLength={80} required />
                <Button type="submit">Salvar nome</Button>
              </form>
            </details>
          </Card>
        ))}
      </section>
    </div>
  )
}
