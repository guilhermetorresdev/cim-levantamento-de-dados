// @vitest-environment jsdom
import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { gerarCsv } from './csv'
import { gerarQuestionario } from './gerar'
import { lerXlsx } from './xlsx'

function linha(n: number, valores: string[]) {
  const celulas = valores
    .map((v, i) => (v ? `<c r="${String.fromCharCode(65 + i)}${n}" t="inlineStr"><is><t>${v}</t></is></c>` : ''))
    .join('')
  return `<row r="${n}">${celulas}</row>`
}

function xlsx(linhas: string[][], validacoes = '') {
  const arquivos = {
    'xl/workbook.xml': `<workbook xmlns:r="urn:r"><sheets><sheet name="Dados" r:id="r1"/><sheet name="Listas" state="hidden" r:id="r2"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Target="worksheets/sheet2.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns:x14="urn:x14" xmlns:xm="urn:xm"><sheetData>${linhas.map((l, i) => linha(i + 1, l)).join('')}</sheetData>${validacoes}</worksheet>`,
    'xl/worksheets/sheet2.xml': `<worksheet><sheetData>${linha(1, ['Mensal'])}${linha(2, ['Anual'])}</sheetData></worksheet>`,
  }
  return zipSync(Object.fromEntries(Object.entries(arquivos).map(([k, v]) => [k, new Uint8Array(strToU8(v))])))
}

const gerar = (linhas: string[][], validacoes = '') =>
  gerarQuestionario('teste.xlsx', lerXlsx(xlsx(linhas, validacoes)))

const TABELA = [
  ['Título solto'],
  ['ID', 'Tema', 'Dado', 'Pergunta para a Secretaria', 'Tem esse dado?', 'Periodicidade', 'Observações'],
  ['A-01', 'Oferta', 'Turmas por núcleo', 'Quem mantém?'],
  ['A-02', 'Custo', 'Custo anual', 'Onde está?'],
]

describe('planilha para questionário', () => {
  it('cada linha vira uma pergunta, com as colunas em branco para responder', () => {
    const q = gerar(TABELA)
    expect(q.nome).toBe('teste')
    expect(q.perguntas.map((p) => p.id)).toEqual(['A-01', 'A-02'])
    expect(q.perguntas[0]).toMatchObject({
      tema: 'Oferta',
      dado: 'Turmas por núcleo',
      contexto: 'Quem mantém?',
      pergunta: 'Tem esse dado?',
      opcoes: ['Sim', 'Parcial', 'Não', 'Não sei'],
      detalharSe: ['Sim', 'Parcial'],
    })
    expect(q.perguntas[0].campos.map((c) => [c.rotulo, c.tipo])).toEqual([
      ['Periodicidade', 'texto'],
      ['Observações', 'texto-longo'],
    ])
  })

  it('usa a lista suspensa escrita na própria célula', () => {
    const q = gerar(TABELA, '<dataValidations><dataValidation type="list" sqref="E3:E4"><formula1>"Tenho,Não"</formula1></dataValidation></dataValidations>')
    expect(q.perguntas[0].opcoes).toEqual(['Tenho', 'Não'])
    expect(q.perguntas[0].detalharSe).toEqual(['Tenho'])
  })

  it('usa a lista suspensa que aponta para uma aba oculta (formato x14)', () => {
    const q = gerar(TABELA, "<extLst><x14:dataValidation type=\"list\"><x14:formula1><xm:f>Listas!$A$1:$A$2</xm:f></x14:formula1><xm:sqref>F3:F4</xm:sqref></x14:dataValidation></extLst>")
    expect(q.perguntas[0].campos[0]).toMatchObject({ tipo: 'lista', opcoes: ['Mensal', 'Anual'] })
  })

  it('sem pergunta nem lista, gera só campos de texto e exporta o que foi escrito', () => {
    const q = gerar([['Código', 'Item', 'Unidade', 'Valor'], ['1', 'Bolas', 'un']])
    expect(q.perguntas[0].opcoes).toEqual([])
    const csv = gerarCsv(q, { [q.perguntas[0].id]: { 'c:Valor': '42' } })
    expect(csv).toContain('"42"')
  })

  it('recusa planilha sem coluna para responder', () => {
    expect(() => gerar([['A', 'B', 'C'], ['1', '2', '3']])).toThrow(/Não achei perguntas/)
  })

  it('recusa arquivo que não é xlsx', () => {
    expect(() => lerXlsx(strToU8('oi'))).toThrow()
  })
})

describe('planilhas como chegam das secretarias', () => {
  const gerar = (linhas: string[][]) => gerarQuestionario('t.xlsx', [{ nome: 'Dados', linhas, listas: [] }]).perguntas
  const titulos = ['ID', 'Tema', 'Dado', 'Fonte', 'Tem o dado?', 'Observação']

  it('ignora a linha de identificação acima da tabela', () => {
    const p = gerar([
      ['Secretaria: Saúde', 'Responsável:', 'Data:'],
      titulos,
      ['S-01', 'Rede', 'Leitos', 'Hospital', '', ''],
      ['S-02', 'Rede', 'Consultas', 'e-SUS', '', ''],
    ])
    expect(p.map((x) => x.dado)).toEqual(['Leitos', 'Consultas'])
    expect(p[0].pergunta).toBe('Tem o dado?')
  })

  it('repete o tema de uma célula mesclada nas linhas de baixo', () => {
    const p = gerar([
      titulos,
      ['S-01', 'Rede', 'Leitos', 'Hospital', '', ''],
      ['S-02', '', 'Consultas', 'e-SUS', '', ''],
      ['S-03', 'Vacinação', 'Doses', 'PNI', '', ''],
      ['S-04', '', 'Cobertura', 'PNI', '', ''],
    ])
    expect(p.map((x) => x.tema)).toEqual(['Rede', 'Rede', 'Vacinação', 'Vacinação'])
  })

  it('usa a linha de seção como tema, sem transformá-la em pergunta', () => {
    const p = gerar([
      ['ID', 'Dado', 'Fonte', 'Tem o dado?', 'Observação'],
      ['Atenção básica'],
      ['S-01', 'Equipes', 'CNES', '', ''],
      ['Urgência'],
      ['S-02', 'Atendimentos', 'UPA', '', ''],
    ])
    expect(p.map((x) => [x.tema, x.dado])).toEqual([['Atenção básica', 'Equipes'], ['Urgência', 'Atendimentos']])
  })

  it('continua perguntando numa coluna de resposta já preenchida em parte', () => {
    const p = gerar([
      titulos,
      ['S-01', 'Rede', 'Leitos', 'Hospital', 'Sim', ''],
      ['S-02', 'Rede', 'Consultas', 'e-SUS', '', ''],
    ])
    expect(p.map((x) => x.pergunta)).toEqual(['Tem o dado?', 'Tem o dado?'])
    expect(p[0].opcoes).toContain('Não sei')
    expect(p[0].contexto).toContain('Tem o dado? Na planilha já está: Sim')
  })
})
