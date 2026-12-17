import * as XLSX from 'xlsx'
import { describe, expect, it } from 'vitest'
import { ehExcel, gerarExcel, lerExcel } from './excel'
import { gerarQuestionario } from './gerar'

function arquivo(bookType: XLSX.BookType) {
  const livro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(
    livro,
    XLSX.utils.aoa_to_sheet([
      ['ID', 'Dado', 'A secretaria tem esse dado?', 'Observações'],
      ['A-01', 'Turmas por núcleo'],
      ['A-02', 'Custo anual'],
    ]),
    'Dados',
  )
  return new Uint8Array(XLSX.write(livro, { type: 'array', bookType }) as ArrayBuffer)
}

describe('formatos de Excel', () => {
  it.each(['xls', 'xlsb'] as const)('gera as perguntas a partir de .%s', async (formato) => {
    const nome = `levantamento.${formato}`
    const q = gerarQuestionario(nome, await lerExcel(nome, arquivo(formato)))
    expect(q.nome).toBe('levantamento')
    expect(q.perguntas.map((p) => p.dado)).toEqual(['Turmas por núcleo', 'Custo anual'])
    expect(q.perguntas[0].opcoes).toEqual(['Sim', 'Parcial', 'Não', 'Não sei'])
  })

  it.each(['a.xlsx', 'a.XLS', 'a.xlsm', 'a.xlsb'])('aceita %s', (nome) => {
    expect(ehExcel(nome)).toBe(true)
  })

  it.each(['a.pdf', 'a.docx', 'a.xlsx.exe'])('recusa %s', (nome) => {
    expect(ehExcel(nome)).toBe(false)
  })
})

describe('gerarExcel', () => {
  it('devolve um .xlsx com os dados preenchidos, e texto com = não vira fórmula', async () => {
    const tabela = [
      ['ID', 'Resposta', 'Observações'],
      ['A-01', 'Sim', '=1+1'],
    ]
    const livro = XLSX.read(await gerarExcel(tabela), { type: 'array' })
    const aba = livro.Sheets.Respostas
    expect(XLSX.utils.sheet_to_json(aba, { header: 1 })).toEqual(tabela)
    expect(aba.C2.f).toBeUndefined()
  })
})
