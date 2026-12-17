import { tabelaDe } from './csv'
import { describe, expect, it } from 'vitest'
import { ESPORTES } from '@/content/esportes'
import { gerarCsv } from './csv'

describe('gerarCsv', () => {
  it('tem cabeçalho e uma linha por item da planilha', () => {
    const linhas = gerarCsv(ESPORTES, {}).split('\r\n')
    expect(linhas).toHaveLength(9)
    expect(linhas[1]).toContain('ES-01')
    expect(linhas[8]).toContain('I-01')
  })

  it.each(['=1+1', '+55', '-x', '@cmd'])('neutraliza %s', (valor) => {
    const csv = gerarCsv(ESPORTES, { 'ES-01': { resposta: 'Sim', sistema: valor } })
    expect(csv).toContain(`"'${valor}"`)
  })

  it('escapa aspas', () => {
    const csv = gerarCsv(ESPORTES, { 'ES-01': { resposta: 'Sim', sistema: 'a "b"; c' } })
    expect(csv).toContain('"a ""b""; c"')
  })

  it.each(['Não', 'Não sei'])('não exporta detalhe antigo quando a resposta é %s', (resposta) => {
    const csv = gerarCsv(ESPORTES, { 'ES-01': { resposta, sistema: 'arquivo antigo' } })
    expect(csv).not.toContain('arquivo antigo')
  })
})

describe('contato de quem tem o dado', () => {
  const secretaria = {
    slug: 't',
    nome: 'T',
    perguntas: [
      { id: 'A', tema: 'T', dado: 'D', pergunta: 'Tem?', opcoes: ['Sim', 'Não sei'], detalharSe: ['Sim'], campos: [] },
    ],
  }

  it('sai na exportação quando a resposta é "Não sei"', () => {
    const [cabecalho, linha] = tabelaDe(secretaria, { A: { resposta: 'Não sei', contato: 'Setor X, ramal 12' } })
    expect(cabecalho.at(-1)).toBe('Contato de quem tem o dado')
    expect(linha.at(-1)).toBe('Setor X, ramal 12')
  })

  it('não sai se a pessoa trocou a resposta depois', () => {
    const [, linha] = tabelaDe(secretaria, { A: { resposta: 'Sim', contato: 'Setor X' } })
    expect(linha.at(-1)).toBe('')
  })
})

describe('exportação de todos os envios', () => {
  it('alinha pelo título colunas de questionários diferentes', async () => {
    const { juntarTabelas } = await import('./csv')
    expect(
      juntarTabelas(['Quem'], [
        { antes: ['Ana'], tabela: [['ID', 'Fonte'], ['A', 'censo']] },
        { antes: ['Beto'], tabela: [['ID', 'Ramal', 'Fonte'], ['B', '12', 'rh']] },
      ]),
    ).toEqual([['Quem', 'ID', 'Fonte', 'Ramal'], ['Ana', 'A', 'censo', ''], ['Beto', 'B', 'rh', '12']])
  })
})

describe('pergunta que já tem campo de contato', () => {
  const pergunta = {
    id: 'I', tema: 'T', dado: 'D', pergunta: 'Fonte?', opcoes: ['Sim', 'Não sei'], detalharSe: ['Sim', 'Não sei'],
    campos: [{ id: 'contato', rotulo: 'Com quem a gente fala?', tipo: 'texto' as const }],
  }

  it('não pede o contato duas vezes nem o exporta em duas colunas', async () => {
    const { pedeContato } = await import('./csv')
    const r = { resposta: 'Não sei', contato: 'ramal 12' }
    expect(pedeContato(pergunta, r)).toBe(false)
    const [, linha] = tabelaDe({ slug: 't', nome: 'T', perguntas: [pergunta] }, { I: r })
    expect(linha.filter((v) => v === 'ramal 12')).toHaveLength(1)
  })
})
