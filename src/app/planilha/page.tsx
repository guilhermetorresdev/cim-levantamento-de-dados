import Link from 'next/link'
import { Card } from '@shared/ui'
import AnexarPlanilha from '@/components/AnexarPlanilha'
import { estaLogado } from '@/lib/painel'

export default async function PaginaDaPlanilha() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      {(await estaLogado()) ? (
        <AnexarPlanilha />
      ) : (
        <Card className="space-y-6 p-6 text-center sm:p-10">
          <h1 className="text-3xl font-bold text-betim-gray-800">Só a equipe adiciona planilhas</h1>
          <p className="text-xl text-betim-gray-700">Entre no painel com a senha e volte aqui.</p>
          <Link href="/painel" className="flex min-h-16 items-center justify-center rounded-betim bg-portal-accent-strong px-5 text-xl font-bold text-white hover:bg-portal-accent-dark">
            Entrar no painel
          </Link>
        </Card>
      )}
    </div>
  )
}
