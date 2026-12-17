'use client'

import { useState } from 'react'
import { Button } from '@shared/ui'

export default function CopiarLink({ caminho }: { caminho: string }) {
  const [texto, setTexto] = useState('Copiar link')
  return (
    <Button
      variant="outline"
      onClick={async () => {
        const url = new URL(caminho, window.location.origin).href
        try {
          await navigator.clipboard.writeText(url)
          setTexto('Link copiado')
        } catch {
          setTexto(url)
        }
        setTimeout(() => setTexto('Copiar link'), 4000)
      }}
    >
      <span aria-live="polite">{texto}</span>
    </Button>
  )
}
