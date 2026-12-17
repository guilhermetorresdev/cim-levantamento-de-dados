import { notFound } from 'next/navigation'
import Questionario from '@/components/Questionario'
import { SECRETARIAS } from '@/content/secretarias'
import { buscarPlanilha } from '@/lib/planilhas'

export default async function PaginaDaSecretaria({ params }: { params: Promise<{ secretaria: string }> }) {
  const { secretaria: slug } = await params
  const fixa = SECRETARIAS.find((s) => s.slug === slug)
  const salva = fixa ? null : await buscarPlanilha(slug)
  const secretaria = fixa ?? salva
  if (!secretaria) notFound()

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <Questionario key={slug} secretaria={secretaria} arquivoHref={salva ? `/api/planilhas/${slug}/arquivo` : undefined} />
    </div>
  )
}
