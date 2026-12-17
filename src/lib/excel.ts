import { lerXlsx, type Aba } from './xlsx'

export const EXTENSOES = ['.xlsx', '.xls', '.xlsm', '.xlsb'] as const

export function ehExcel(nome: string): boolean {
  return EXTENSOES.some((e) => nome.toLowerCase().endsWith(e))
}

/**
 * Lê qualquer um dos formatos de `EXTENSOES`. `.xlsx` e `.xlsm` usam o leitor próprio, que
 * entende listas suspensas; `.xls` e `.xlsb` passam pelo SheetJS, carregado só nesse caso e
 * sem listas suspensas (a edição comunitária não as lê).
 */
export async function lerExcel(nome: string, bytes: Uint8Array): Promise<Aba[]> {
  if (/\.xls[xm]$/i.test(nome)) return lerXlsx(bytes)

  const XLSX = await import('xlsx')
  const livro = XLSX.read(bytes, { type: 'array', sheetRows: 5000 })
  return livro.SheetNames.flatMap((aba, i) => {
    if (livro.Workbook?.Sheets?.[i]?.Hidden) return []
    const linhas = XLSX.utils
      .sheet_to_json<unknown[]>(livro.Sheets[aba], { header: 1, raw: false, defval: '' })
      .map((linha) => linha.map((v) => String(v ?? '').replace(/\s+/g, ' ').trim()))
    return [{ nome: aba, linhas, listas: [] }]
  })
}

/** `.xlsx` com as respostas. As células são gravadas como texto, nunca como fórmula. */
export async function gerarExcel(tabela: string[][]): Promise<ArrayBuffer> {
  const XLSX = await import('xlsx')
  const aba = XLSX.utils.aoa_to_sheet(tabela)
  aba['!cols'] = (tabela[0] ?? []).map((_, c) => ({
    wch: Math.min(60, Math.max(10, ...tabela.map((l) => (l[c] ?? '').length + 2))),
  }))
  const livro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(livro, aba, 'Respostas')
  return XLSX.write(livro, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
}
