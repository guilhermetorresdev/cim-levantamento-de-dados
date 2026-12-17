import { describe, expect, it } from 'vitest'
import type { Secretaria } from '@/content/tipos'
import { EnvioInvalido, lerEnvio, tabelaParaGravar } from './envio'

const base = { protocolo: '3f2b8c1e-6a4d-4e7b-9c2a-1d5e8f0a7b6c', slug: 't', nome: 'Maria', contato: '', respostas: {} }
const secretaria: Secretaria = {
  slug: 't',
  nome: 'T',
  perguntas: [
    { id: 'A', tema: 'T', dado: 'D', pergunta: 'Tem?', opcoes: ['Sim', 'Não', 'Não sei'], detalharSe: ['Sim'], campos: [] },
  ],
}

describe('envio das respostas', () => {
  it('aceita um envio completo, com contato em branco', () => {
    expect(lerEnvio(base)).toMatchObject({ nome: 'Maria', contato: '' })
  })

  it.each([null, { ...base, nome: '  ' }, { ...base, protocolo: 'x' }, { ...base, respostas: { A: { resposta: 1 } } }])(
    'recusa %j',
    (bruto) => {
      expect(() => lerEnvio(bruto)).toThrow(EnvioInvalido)
    },
  )

  it.each([{}, { A: {} }, { A: { resposta: 'inventada' } }])('não grava sem resposta válida: %j', (respostas) => {
    expect(() => tabelaParaGravar(secretaria, respostas as never)).toThrow(EnvioInvalido)
  })

  it('grava só o que pertence às perguntas', () => {
    const tabela = tabelaParaGravar(secretaria, { A: { resposta: 'Não', intruso: 'x' }, Z: { resposta: 'Sim' } })
    expect(tabela).toHaveLength(2)
    expect(JSON.stringify(tabela)).not.toContain('intruso')
  })
})
