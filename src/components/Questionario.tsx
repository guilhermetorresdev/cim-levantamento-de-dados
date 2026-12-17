'use client'

import { useState, useSyncExternalStore } from 'react'
import { Button, Card } from '@shared/ui'
import EnviarRespostas from '@/components/EnviarRespostas'
import { SelectField, TextArea, TextField } from '@shared/ui'
import type { Campo, Secretaria } from '@/content/tipos'
import { CONTATO, gerarCsv, mostraCampos, pedeContato, resumoDa, rotuloDaOpcao, tabelaDe } from '@/lib/csv'
import { gerarExcel } from '@/lib/excel'
import { apagar, assinar, gravar, ler, lerNoServidor } from '@/lib/rascunho'

const GRANDE = 'min-h-16 w-full text-xl'
// Rótulos dos campos em tamanho de leitura; o padrão do kit é miúdo para quem não usa formulário todo dia.
const CAMPOS = 'space-y-5 [&_label]:!text-base'
/** Quantos campos de detalhe aparecem de cara; os outros ficam atrás de "Quero dar mais detalhes". */
const CAMPOS_A_VISTA = 3

function baixar(nome: string, conteudo: BlobPart, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  setTimeout(() => URL.revokeObjectURL(url))
}

function CampoDeDetalhe({
  campo,
  valor,
  aoMudar,
}: {
  campo: Campo
  valor: string
  aoMudar: (valor: string) => void
}) {
  if (campo.tipo === 'lista') {
    return (
      <SelectField labelPlacement="above" label={campo.rotulo} value={valor} onChange={(e) => aoMudar(e.target.value)}>
        <option value="">Escolha...</option>
        {campo.opcoes?.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </SelectField>
    )
  }
  if (campo.tipo === 'texto-longo') {
    return <TextArea label={campo.rotulo} value={valor} onChange={(e) => aoMudar(e.target.value)} />
  }
  return <TextField label={campo.rotulo} value={valor} onChange={(e) => aoMudar(e.target.value)} />
}

export default function Questionario({ secretaria, arquivoHref }: { secretaria: Secretaria; arquivoHref?: string }) {
  const { slug, perguntas } = secretaria
  const respostas = useSyncExternalStore(assinar, () => ler(slug), lerNoServidor)
  // -1 = tela de início; perguntas.length = tela final
  const [passo, setPasso] = useState(-1)

  function irPara(novo: number) {
    setPasso(novo)
    window.scrollTo({ top: 0 })
  }

  if (passo === -1) {
    const primeiraSemResposta = perguntas.findIndex((p) => !resumoDa(p, respostas[p.id]))
    const respondidas = perguntas.filter((p) => resumoDa(p, respostas[p.id])).length
    return (
      <Card className="space-y-6 p-6 text-center sm:p-10">
        <h1 className="text-3xl font-bold text-betim-gray-800">{secretaria.nome}</h1>
        <p className="text-xl text-betim-gray-700">
          {perguntas.length === 1 ? 'É 1 pergunta.' : `São ${perguntas.length} perguntas.`} Responda o que souber.
        </p>
        <ul className="space-y-3 rounded-kit bg-portal-accent-soft p-5 text-left text-lg text-betim-gray-800">
          <li>Aparece uma pergunta de cada vez.</li>
          <li>Não sabe? Tudo bem, é só apertar “Não sei”.</li>
          <li>Pode parar e continuar depois, neste mesmo aparelho.</li>
          <li>No final, você confere e envia.</li>
        </ul>
        <p className="text-base text-betim-gray-600">
          Por favor, não escreva nome, idade ou endereço de aluno ou de participante.
        </p>
        {respondidas === 0 ? (
          <Button className={GRANDE} onClick={() => irPara(0)}>
            Começar
          </Button>
        ) : (
          <div className="space-y-3">
            <p className="text-xl font-bold text-betim-gray-800">
              Você já respondeu {respondidas} de {perguntas.length}.
            </p>
            <Button className={GRANDE} onClick={() => irPara(primeiraSemResposta < 0 ? perguntas.length : primeiraSemResposta)}>
              {primeiraSemResposta < 0 ? 'Conferir e enviar' : 'Continuar de onde parei'}
            </Button>
            <Button
              variant="outline"
              className={GRANDE}
              onClick={() => {
                if (window.confirm('Começar de novo apaga as respostas já dadas. Continuar?')) {
                  apagar(slug)
                  irPara(0)
                }
              }}
            >
              Começar de novo
            </Button>
          </div>
        )}
        {arquivoHref && (
          <a
            href={arquivoHref}
            download
            className="flex min-h-11 items-center justify-center text-lg font-semibold text-portal-accent-text underline"
          >
            Baixar a planilha original
          </a>
        )}
      </Card>
    )
  }

  if (passo === perguntas.length) {
    const faltam = perguntas.filter((p) => !resumoDa(p, respostas[p.id])).length
    return (
      <Card className="space-y-6 p-6 sm:p-10">
        <h1 className="text-3xl font-bold text-betim-gray-800">
          {faltam === 0 ? 'Pronto! Confira e envie.' : `Falta responder ${faltam}.`}
        </h1>
        <p className="text-lg text-betim-gray-700">Quer mudar alguma resposta? É só tocar nela.</p>
        <ul className="space-y-3">
          {perguntas.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => irPara(i)}
                className="flex min-h-11 w-full flex-col items-start rounded-kit border-2 border-betim-gray-200 p-3 text-left hover:bg-portal-accent-soft"
              >
                <span className="text-base text-betim-gray-700">{p.dado}</span>
                <span className="text-lg font-bold text-betim-gray-800">
                  {p.opcoes.length ? rotuloDaOpcao(resumoDa(p, respostas[p.id])) || 'Sem resposta' : resumoDa(p, respostas[p.id]) || 'Sem resposta'}
                </span>
                <span className="mt-1 self-end text-base font-semibold text-portal-accent-text underline">Mudar</span>
              </button>
            </li>
          ))}
        </ul>
        <EnviarRespostas slug={slug} respostas={respostas} faltam={faltam} />
        <details className="border-t-2 border-betim-gray-200 pt-4">
          <summary className="min-h-11 cursor-pointer py-2 text-center text-lg font-semibold text-portal-accent-text">
            Quero guardar uma cópia das respostas
          </summary>
          <div className="space-y-3 pt-3">
        <Button
          variant="outline"
          className={GRANDE}
          onClick={async () => {
            try {
              baixar(
                `levantamento-${slug}.xlsx`,
                await gerarExcel(tabelaDe(secretaria, respostas)),
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              )
            } catch {
              window.alert('Não consegui gerar o Excel. Tente o botão “Baixar em outro formato (CSV)”.')
            }
          }}
        >
          Baixar para abrir no Excel
        </Button>
        <Button
          variant="outline"
          className={GRANDE}
          onClick={() => baixar(`levantamento-${slug}.csv`, gerarCsv(secretaria, respostas), 'text/csv;charset=utf-8')}
        >
          Baixar em outro formato (CSV)
        </Button>
          </div>
        </details>
        <Button
          variant="ghost"
          className="w-full"
          onClick={() => {
            if (window.confirm('Apagar todas as respostas deste computador?')) {
              apagar(slug)
              irPara(-1)
            }
          }}
        >
          Apagar respostas
        </Button>
      </Card>
    )
  }

  const p = perguntas[passo]
  const r = respostas[p.id] ?? {}
  const detalha = mostraCampos(p, r)

  return (
    <Card className="space-y-6 p-6 sm:p-10">
      <div className="space-y-2">
        <p className="text-base font-semibold text-betim-gray-600" aria-live="polite">
          Pergunta {passo + 1} de {perguntas.length}
        </p>
        <progress
          className="h-3 w-full appearance-none overflow-hidden rounded-full bg-betim-gray-200 [&::-moz-progress-bar]:bg-portal-accent-strong [&::-webkit-progress-bar]:bg-betim-gray-200 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-portal-accent-strong"
          aria-label="Andamento"
          value={passo + 1}
          max={perguntas.length}
        />
      </div>

      <div className="space-y-3">
        <p className="text-base font-semibold text-portal-accent-text">{p.tema}</p>
        <h1 className="text-2xl font-bold text-betim-gray-800">{p.dado}</h1>
        {p.contexto && (
          <div className="rounded-kit bg-portal-accent-soft p-4">
            <p className="text-base font-bold text-betim-gray-800">Para te ajudar</p>
            <p className="mt-1 whitespace-pre-line text-base text-betim-gray-700">{p.contexto}</p>
          </div>
        )}
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-3 text-xl font-bold text-betim-gray-800">{p.pergunta}</legend>
        {p.opcoes.map((opcao) => (
          <Button
            key={opcao}
            className={GRANDE}
            variant={r.resposta === opcao ? 'primary' : 'outline'}
            aria-pressed={r.resposta === opcao}
            onClick={() => gravar(slug, p.id, 'resposta', opcao)}
          >
            {r.resposta === opcao && <span aria-hidden="true">✓</span>}
            {rotuloDaOpcao(opcao)}
          </Button>
        ))}
      </fieldset>

      {detalha && (
        <div className="space-y-5 border-t-2 border-betim-gray-200 pt-6">
          <div>
            <h2 className="text-xl font-bold text-betim-gray-800">Se souber, conte pra gente</h2>
            <p className="text-base text-betim-gray-700">Nada aqui é obrigatório.</p>
          </div>
          {(() => {
            const campo = (c: Campo) => (
              <CampoDeDetalhe
                key={`${p.id}-${c.id}`}
                campo={c}
                valor={r[c.id] ?? ''}
                aoMudar={(v) => gravar(slug, p.id, c.id, v)}
              />
            )
            // Recolher um campo só não poupa nada: só recolhe a partir de dois.
            const corte = p.campos.length > CAMPOS_A_VISTA + 1 ? CAMPOS_A_VISTA : p.campos.length
            return (
              <>
                <div className={CAMPOS}>{p.campos.slice(0, corte).map(campo)}</div>
                {corte < p.campos.length && (
                  <details key={p.id} className="rounded-kit border-2 border-betim-gray-200 px-4 py-2">
                    <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold text-portal-accent-text">
                      Quero dar mais detalhes
                    </summary>
                    <div className={`${CAMPOS} pb-3 pt-2`}>{p.campos.slice(corte).map(campo)}</div>
                  </details>
                )}
              </>
            )
          })()}
        </div>
      )}

      {pedeContato(p, r) && (
        <div className={`${CAMPOS} border-t-2 border-betim-gray-200 pt-6`}>
          <div>
            <h2 className="text-xl font-bold text-betim-gray-800">Sabe quem pode ter esse dado?</h2>
            <p className="mt-1 text-base text-betim-gray-700">
              Deixe um telefone, e-mail, setor ou o que for mais fácil para entrarmos em contato. Não é obrigatório.
            </p>
          </div>
          <TextArea
            key={`${p.id}-${CONTATO.id}`}
            label="Observações (opcional)"
            value={r[CONTATO.id] ?? ''}
            onChange={(e) => gravar(slug, p.id, CONTATO.id, e.target.value)}
          />
        </div>
      )}

      {!resumoDa(p, r) && (
        <p id="resposta-obrigatoria" className="text-center text-lg text-betim-gray-700">
          {p.opcoes.length
            ? "Escolha uma resposta para continuar."
            : "Escreva uma resposta para continuar. Se não tiver esse dado, escreva “Não temos” ou “Não sei”."}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" className="min-h-14 text-lg" onClick={() => irPara(passo - 1)}>
          Voltar
        </Button>
        <Button
          className="min-h-14 text-lg disabled:!bg-betim-gray-200 disabled:!text-betim-gray-700"
          disabled={!resumoDa(p, r)}
          aria-describedby={resumoDa(p, r) ? undefined : "resposta-obrigatoria"}
          onClick={() => irPara(passo + 1)}
        >
          Próxima
        </Button>
      </div>
    </Card>
  )
}
