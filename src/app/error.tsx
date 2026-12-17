'use client'

import { Button } from '@shared/ui'

export default function Erro({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 text-center">
      <h1 className="text-3xl font-bold text-betim-gray-800">Alguma coisa deu errado.</h1>
      <Button onClick={reset}>Tentar de novo</Button>
    </div>
  )
}
