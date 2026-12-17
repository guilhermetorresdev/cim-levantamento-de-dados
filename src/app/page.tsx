import Link from 'next/link'
import { SECRETARIAS } from '@/content/secretarias'
import { listarPlanilhas } from '@/lib/planilhas'

export default async function Inicio() {
  const itens = [...SECRETARIAS, ...(await listarPlanilhas())]
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8 px-4 py-12 text-center">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold text-betim-gray-800">De qual secretaria você é?</h1>
        <p className="text-xl text-betim-gray-700">Aperte o botão e responda as perguntas.</p>
      </div>
      <ul className="space-y-3">
        {itens.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/${s.slug}`}
              className="flex min-h-16 items-center justify-center rounded-betim bg-portal-accent-strong px-5 text-xl font-bold text-white hover:bg-portal-accent-dark"
            >
              {s.nome}
            </Link>
          </li>
        ))}
      </ul>
      <div className="space-y-3 text-left text-lg text-betim-gray-700">
        <h2 className="text-xl font-bold text-betim-gray-800">Como funciona</h2>
        <ol className="list-decimal space-y-2 pl-6">
          <li>Escolha a sua secretaria no botão acima.</li>
          <li>Responda uma pergunta por vez. Se não souber, aperte “Não sei”.</li>
          <li>No final, escreva o seu nome e aperte “Enviar respostas”.</li>
        </ol>
      </div>
    </div>
  )
}
