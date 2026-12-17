'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertBox, Button, Card, TextField } from '@shared/ui'
import type { Secretaria } from '@/content/tipos'
import { gerarQuestionario } from '@/lib/gerar'
import { EXTENSOES, ehExcel, lerExcel } from '@/lib/excel'

type Lida = { arquivo: File; perguntas: Secretaria['perguntas'] }

export default function AnexarPlanilha() {
  const router = useRouter()
  const [lida, setLida] = useState<Lida | null>(null)
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)

  async function abrir(arquivo: File) {
    setErro('')
    if (!ehExcel(arquivo.name)) {
      setErro('Esse arquivo não é do Excel. Anexe um arquivo .xlsx, .xls, .xlsm ou .xlsb.')
      return
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      setErro('Essa planilha tem mais de 5 MB. Anexe uma menor.')
      return
    }
    setOcupado(true)
    try {
      const abas = await lerExcel(arquivo.name, new Uint8Array(await arquivo.arrayBuffer()))
      const gerada = gerarQuestionario(arquivo.name, abas)
      setNome(gerada.nome.slice(0, 80))
      setLida({ arquivo, perguntas: gerada.perguntas })
    } catch (e) {
      setErro(e instanceof Error && /planilha/i.test(e.message) ? e.message : 'Não consegui ler esse arquivo. Confira se ele abre no Excel.')
    } finally {
      setOcupado(false)
    }
  }

  async function salvar({ arquivo, perguntas }: Lida) {
    setErro('')
    setOcupado(true)
    const form = new FormData()
    form.set('nome', nome)
    form.set('perguntas', JSON.stringify(perguntas))
    form.set('arquivo', arquivo)
    try {
      const resposta = await fetch('/api/planilhas', { method: 'POST', body: form })
      const corpo = (await resposta.json()) as { slug?: string; erro?: string }
      if (!resposta.ok || !corpo.slug) {
        setErro(corpo.erro || 'Não consegui salvar a planilha agora. Tente de novo.')
        setOcupado(false)
        return
      }
      router.push(`/${corpo.slug}`)
      // O menu é montado no servidor: sem o refresh, o item novo não aparece.
      router.refresh()
    } catch {
      setErro('Não consegui salvar a planilha. Confira a internet e tente de novo.')
      setOcupado(false)
    }
  }

  const aviso = erro && (
    <div role="alert" className="text-left">
      <AlertBox variant="warning">{erro}</AlertBox>
    </div>
  )

  if (lida) {
    return (
      <Card className="space-y-6 p-6 sm:p-10">
        <h1 className="text-center text-3xl font-bold text-betim-gray-800">Salvar no site</h1>
        <p className="text-center text-xl text-betim-gray-700">
          {lida.perguntas.length === 1 ? 'Achei 1 pergunta' : `Achei ${lida.perguntas.length} perguntas`} em “{lida.arquivo.name}”.
        </p>
        <details className="rounded-kit border-2 border-betim-gray-200 p-3">
          <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold text-portal-accent-text">
            Conferir as perguntas antes de salvar
          </summary>
          <ol className="mt-2 space-y-4">
            {lida.perguntas.map((p, i) => (
              <li key={p.id} className="border-t border-betim-gray-200 pt-3 text-base text-betim-gray-700">
                <span className="block">{i + 1}. {p.tema}</span>
                <strong className="block text-betim-gray-800">{p.dado}</strong>
                <span className="block">{p.opcoes.length ? `${p.pergunta} (${p.opcoes.join(' / ')})` : 'Sem botões, a pessoa escreve a resposta'}</span>
                {p.campos.length > 0 && <span className="block">Campos para escrever: {p.campos.map((c) => c.rotulo).join(', ')}</span>}
              </li>
            ))}
          </ol>
        </details>
        <TextField label="Nome que vai aparecer no menu Secretarias" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} />
        <AlertBox variant="warning">
          A planilha vai ficar pública: qualquer pessoa que abrir o site vai poder ver as perguntas e baixar o arquivo.
          Não salve planilha com nome, telefone, endereço ou documento de ninguém.
        </AlertBox>
        {aviso}
        <Button className="min-h-16 w-full text-xl" loading={ocupado} disabled={!nome.trim()} onClick={() => void salvar(lida)}>
          Salvar no site
        </Button>
        <Button
          variant="ghost"
          className="w-full"
          disabled={ocupado}
          onClick={() => {
            setErro('')
            setLida(null)
          }}
        >
          Escolher outra planilha
        </Button>
      </Card>
    )
  }

  return (
    <Card className="space-y-6 p-6 text-center sm:p-10">
      <h1 className="text-3xl font-bold text-betim-gray-800">Anexe a planilha</h1>
      <p className="text-xl text-betim-gray-700">As perguntas vão ser criadas a partir dela.</p>
      <input
        ref={entrada}
        type="file"
        accept={EXTENSOES.join(',')}
        className="hidden"
        aria-label="Arquivo da planilha"
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          e.target.value = ''
          if (arquivo) void abrir(arquivo)
        }}
      />
      <Button className="min-h-16 w-full text-xl" loading={ocupado} onClick={() => entrada.current?.click()}>
        Escolher planilha
      </Button>
      {aviso}
      <div className="space-y-2 text-left text-base text-betim-gray-700">
        <h2 className="text-lg font-bold text-betim-gray-800">Como a planilha precisa ser</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>Cada linha da tabela vira uma pergunta.</li>
          <li>Colunas já preenchidas aparecem como explicação.</li>
          <li>Colunas em branco são o que a pessoa vai responder.</li>
          <li>Se a célula tem uma lista suspensa, as opções dela viram as respostas.</li>
        </ul>
        <p>Nada é enviado até você apertar “Salvar no site”, na próxima tela.</p>
      </div>
    </Card>
  )
}
