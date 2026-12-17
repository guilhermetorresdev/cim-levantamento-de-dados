'use client'

import { useState } from 'react'
import { AlertBox, Button, TextField } from '@shared/ui'
import type { Respostas } from '@/lib/csv'
import { guardarEnvio, lerEnvioFeito } from '@/lib/rascunho'

export default function EnviarRespostas({ slug, respostas, faltam }: { slug: string; respostas: Respostas; faltam: number }) {
  const [feito, setFeito] = useState(() => lerEnvioFeito(slug))
  const [protocoloNovo] = useState(() => crypto.randomUUID())
  const [nome, setNome] = useState(feito?.nome ?? '')
  const [contato, setContato] = useState(feito?.contato ?? '')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  const atual = JSON.stringify(respostas)
  // Outro nome é outra pessoa usando o mesmo computador: vira um envio novo, sem sobrescrever o anterior.
  const correcao = !!feito && feito.nome === nome.trim()

  async function enviar() {
    setErro('')
    setEnviando(true)
    const protocolo = correcao ? feito.protocolo : protocoloNovo
    try {
      const resposta = await fetch('/api/respostas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ protocolo, slug, nome, contato, respostas }),
      })
      if (resposta.ok) {
        const novo = { protocolo, nome: nome.trim(), contato: contato.trim(), respostas: atual }
        guardarEnvio(slug, novo)
        setFeito(novo)
      } else {
        const corpo = (await resposta.json().catch(() => ({}))) as { erro?: string }
        setErro(corpo.erro || 'Não consegui enviar agora. Tente de novo, ou baixe o Excel.')
      }
    } catch {
      setErro('Não consegui enviar. Confira a internet e tente de novo.')
    }
    setEnviando(false)
  }

  if (feito && feito.respostas === atual) {
    return (
      <div role="status" ref={(el) => el?.scrollIntoView?.({ block: 'center' })}>
        <AlertBox variant="success">
          <strong>Respostas enviadas. Obrigado!</strong> A Fundação Beta já recebeu, você não precisa mandar mais nada.
        </AlertBox>
      </div>
    )
  }

  return (
    <div className="space-y-4 border-t-2 border-betim-gray-200 pt-6">
      <h2 className="text-2xl font-bold text-betim-gray-800">Enviar para a Fundação Beta</h2>
      {feito && (
        <p className="text-lg text-betim-gray-700">Você já enviou e depois mudou alguma resposta. Envie a correção.</p>
      )}
      <TextField label="Seu nome" value={nome} maxLength={160} autoComplete="name" onChange={(e) => setNome(e.target.value)} />
      <TextField label="Seu telefone ou e-mail (opcional)" value={contato} maxLength={254} onChange={(e) => setContato(e.target.value)} />
      <p className="text-base text-betim-gray-600">
        Ao enviar, o seu nome, o contato e as respostas vão para a equipe da Fundação Beta. Eles não aparecem no site e são apagados depois de 2 anos.
      </p>
      {erro && (
        <div role="alert">
          <AlertBox variant="warning">{erro}</AlertBox>
        </div>
      )}
      <Button className="min-h-16 w-full text-xl disabled:!bg-betim-gray-200 disabled:!text-betim-gray-700" loading={enviando} disabled={!nome.trim() || faltam > 0} onClick={() => void enviar()}>
        {correcao ? 'Enviar correção' : 'Enviar respostas'}
      </Button>
      {(faltam > 0 || !nome.trim()) && (
        <p className="text-center text-base text-betim-gray-700">
          {faltam > 0 ? 'Responda todas as perguntas para poder enviar.' : 'Escreva o seu nome para poder enviar.'}
        </p>
      )}
    </div>
  )
}
