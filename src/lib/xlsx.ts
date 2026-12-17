import { strFromU8, unzipSync } from 'fflate'

/** Leitura mínima de `.xlsx` no navegador: texto das células e listas suspensas. */

export type Aba = {
  nome: string
  /** `linhas[linha][coluna]`, base zero. */
  linhas: string[][]
  listas: { areas: Area[]; opcoes: string[] }[]
}

export type Area = { l1: number; c1: number; l2: number; c2: number }

const MAX_DESCOMPACTADO = 20 * 1024 * 1024
const MAX_LINHAS = 5000
const MAX_COLUNAS = 200

function xml(texto: string): Document {
  return new DOMParser().parseFromString(texto, 'application/xml')
}

function todos(no: Document | Element, nome: string): Element[] {
  return Array.from(no.getElementsByTagName('*')).filter((e) => e.localName === nome)
}

function referencia(ref: string): { l: number; c: number } | null {
  const m = /^\$?([A-Z]+)\$?(\d+)$/.exec(ref)
  if (!m) return null
  let c = 0
  for (const letra of m[1]) c = c * 26 + letra.charCodeAt(0) - 64
  return { l: Number(m[2]) - 1, c: c - 1 }
}

export function areas(sqref: string): Area[] {
  return sqref
    .trim()
    .split(/\s+/)
    .flatMap((trecho) => {
      const [a, b = a] = trecho.split(':')
      const inicio = referencia(a)
      const fim = referencia(b)
      if (inicio && fim) return [{ l1: inicio.l, c1: inicio.c, l2: fim.l, c2: fim.c }]
      // coluna inteira, ex. `E:E`
      const col1 = referencia(`${a}1`)
      const col2 = referencia(`${b}1`)
      return col1 && col2 ? [{ l1: 0, c1: col1.c, l2: Infinity, c2: col2.c }] : []
    })
}

/** Texto de um `<si>` ou `<is>`, sem as anotações fonéticas. */
function textoRico(no: Element): string {
  return todos(no, 't')
    .filter((t) => t.parentElement?.localName !== 'rPh')
    .map((t) => t.textContent ?? '')
    .join('')
}

function lerCelulas(doc: Document, compartilhadas: string[]): string[][] {
  const linhas: string[][] = []
  let l = -1
  for (const row of todos(doc, 'row')) {
    l = row.getAttribute('r') ? Number(row.getAttribute('r')) - 1 : l + 1
    if (l >= MAX_LINHAS) break
    let c = -1
    for (const cel of todos(row, 'c')) {
      c = referencia(cel.getAttribute('r') ?? '')?.c ?? c + 1
      if (c >= MAX_COLUNAS) break
      const tipo = cel.getAttribute('t')
      const v = todos(cel, 'v')[0]?.textContent ?? ''
      let valor = v
      if (tipo === 's') valor = v === '' ? '' : (compartilhadas[Number(v)] ?? '')
      else if (tipo === 'inlineStr') valor = textoRico(cel)
      valor = valor.replace(/\s+/g, ' ').trim()
      if (valor) (linhas[l] ??= [])[c] = valor
    }
  }
  return Array.from(linhas, (linha) => Array.from(linha ?? [], (v) => v ?? ''))
}

export function lerXlsx(bytes: Uint8Array): Aba[] {
  let total = 0
  const arquivos = unzipSync(bytes, {
    filter: (f) => {
      if (!/\.(xml|rels)$/.test(f.name)) return false
      total += f.originalSize
      if (total > MAX_DESCOMPACTADO) throw new Error('Planilha grande demais.')
      return true
    },
  })
  const ler = (caminho: string) => (arquivos[caminho] ? xml(strFromU8(arquivos[caminho])) : null)

  const livro = ler('xl/workbook.xml')
  const rels = ler('xl/_rels/workbook.xml.rels')
  if (!livro || !rels) throw new Error('O arquivo não é uma planilha .xlsx.')

  const alvo = new Map(
    todos(rels, 'Relationship').map((r) => {
      const t = r.getAttribute('Target') ?? ''
      return [r.getAttribute('Id'), t.startsWith('/') ? t.slice(1) : `xl/${t}`]
    }),
  )
  const ss = ler('xl/sharedStrings.xml')
  const compartilhadas = ss ? todos(ss, 'si').map(textoRico) : []

  const abas = todos(livro, 'sheet').flatMap((s) => {
    const rid = Array.from(s.attributes).find((a) => a.localName === 'id')?.value ?? null
    const doc = ler(alvo.get(rid) ?? '')
    if (!doc) return []
    return [{
      nome: s.getAttribute('name') ?? '',
      oculta: (s.getAttribute('state') ?? 'visible') !== 'visible',
      doc,
      linhas: lerCelulas(doc, compartilhadas),
    }]
  })

  const nomeados = new Map(
    todos(livro, 'definedName').map((d) => [d.getAttribute('name'), d.textContent ?? '']),
  )

  function opcoesDe(formula: string, abaAtual: string): string[] {
    let f = formula.trim().replace(/^=/, '')
    if (f.startsWith('"')) {
      return f.replace(/^"|"$/g, '').split(',').map((o) => o.trim()).filter(Boolean)
    }
    f = nomeados.get(f) ?? f
    const corte = f.lastIndexOf('!')
    const nome = corte < 0 ? abaAtual : f.slice(0, corte).replace(/^'|'$/g, '').replace(/''/g, "'")
    const aba = abas.find((a) => a.nome === nome)
    const area = areas(f.slice(corte + 1).replace(/\$/g, ''))[0]
    if (!aba || !area) return []
    const opcoes: string[] = []
    for (let l = area.l1; l <= Math.min(area.l2, aba.linhas.length - 1); l++) {
      for (let c = area.c1; c <= area.c2; c++) {
        const v = aba.linhas[l]?.[c]
        if (v) opcoes.push(v)
      }
    }
    return opcoes
  }

  return abas
    .filter((a) => !a.oculta)
    .map((a) => ({
      nome: a.nome,
      linhas: a.linhas,
      listas: todos(a.doc, 'dataValidation').flatMap((dv) => {
        if (dv.getAttribute('type') !== 'list') return []
        // Forma comum: atributo `sqref` + `<formula1>`. Forma x14: `<xm:sqref>` + `<xm:f>`.
        const sqref = dv.getAttribute('sqref') ?? todos(dv, 'sqref')[0]?.textContent ?? ''
        const f1 = todos(dv, 'formula1')[0]
        const opcoes = [...new Set(opcoesDe(f1?.textContent ?? '', a.nome))]
        return opcoes.length ? [{ areas: areas(sqref), opcoes }] : []
      }),
    }))
}
