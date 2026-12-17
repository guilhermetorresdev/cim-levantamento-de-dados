import type { Campo, Pergunta, Secretaria } from '@/content/tipos'
import type { Aba } from './xlsx'

const OPCOES_PADRAO = ['Sim', 'Parcial', 'Não', 'Não sei']
const SEM_DETALHE = /^(não|nao|não sei|nao sei)$/i

function listaDa(aba: Aba, coluna: number, linha: number): string[] | undefined {
  return aba.listas.find((v) =>
    v.areas.some((a) => coluna >= a.c1 && coluna <= a.c2 && linha >= a.l1 && linha <= a.l2),
  )?.opcoes
}

function perguntasDaAba(aba: Aba): Pergunta[] {
  // O cabeçalho é a linha mais cheia do começo da aba (com 3 ou mais células): acima dele
  // costuma haver título, instrução ou uma linha de "Secretaria / Responsável / Data".
  const cheias = aba.linhas.slice(0, 15).map((l) => l.filter(Boolean).length)
  const maior = Math.max(0, ...cheias)
  if (maior < 3) return []
  const inicio = cheias.indexOf(maior)
  const cabecalho = aba.linhas[inicio]
  // Uma linha com uma célula só, no meio da tabela, é título de seção: vira o tema das de baixo.
  const linhas: { valores: string[]; numero: number; secao: string }[] = []
  let secao = ''
  aba.linhas.forEach((valores, numero) => {
    if (numero <= inicio) return
    const preenchidas = valores.filter(Boolean)
    if (preenchidas.length === 1) secao = preenchidas[0]
    else if (preenchidas.length > 1) linhas.push({ valores, numero, secao })
  })
  if (linhas.length === 0) return []

  const colunas = cabecalho.map((titulo, i) => ({ titulo, i })).filter((c) => c.titulo)
  const preenchida = (i: number) => linhas.some((l) => l.valores[i])
  // Coluna que termina em "?" ou tem lista suspensa continua sendo de resposta mesmo que
  // alguém já tenha preenchido algumas linhas.
  const comecada = (c: { titulo: string; i: number }) =>
    linhas.some((l) => !l.valores[c.i]) && (c.titulo.endsWith('?') || linhas.some((l) => listaDa(aba, c.i, l.numero)))
  const respostas = colunas.filter((c) => !preenchida(c.i) || comecada(c))
  const descricao = colunas.filter((c) => !respostas.includes(c))
  if (descricao.length === 0 || respostas.length === 0) return []

  const colId = descricao.find((c) => /^id$/i.test(c.titulo))
  const colTema = descricao.find((c) => /^tema$/i.test(c.titulo))
  const colPergunta = descricao.find((c) => /pergunta/i.test(c.titulo))
  const resto = descricao.filter((c) => c !== colId && c !== colTema && c !== colPergunta)
  const colDado = resto[0] ?? colPergunta ?? descricao[0]

  // Célula de tema mesclada só traz o valor na primeira linha: repete para baixo.
  let tema = ''
  let secaoAnterior = ''
  return linhas.map(({ valores, numero, secao }, n) => {
    if (secao !== secaoAnterior) tema = secaoAnterior = secao
    if (colTema && valores[colTema.i]) tema = valores[colTema.i]
    const principal = respostas[0]
    const opcoes =
      listaDa(aba, principal.i, numero) ?? (principal.titulo.endsWith('?') ? OPCOES_PADRAO : [])
    // Sem opções não há botão: todas as colunas em branco viram campos de texto.
    const detalhes = opcoes.length ? respostas.slice(1) : respostas
    const campos: Campo[] = detalhes.map((c) => {
      const lista = listaDa(aba, c.i, numero)
      if (lista) return { id: `c:${c.titulo}`, rotulo: c.titulo, tipo: 'lista', opcoes: lista }
      const longo = /observa|coment|descri/i.test(c.titulo)
      return { id: `c:${c.titulo}`, rotulo: c.titulo, tipo: longo ? 'texto-longo' : 'texto' }
    })
    const contexto = [
      colPergunta && colPergunta !== colDado ? valores[colPergunta.i] : '',
      ...resto.slice(1).map((c) => (valores[c.i] ? `${c.titulo}: ${valores[c.i]}` : '')),
      ...respostas.map((c) => (valores[c.i] ? `${c.titulo} Na planilha já está: ${valores[c.i]}` : '')),
    ].filter(Boolean)

    return {
      id: (colId && valores[colId.i]) || `${aba.nome} ${n + 1}`,
      tema: tema || aba.nome,
      dado: valores[colDado.i] || `Linha ${numero + 1}`,
      pergunta: opcoes.length ? principal.titulo : 'Preencha o que souber',
      contexto: contexto.length ? contexto.join('\n') : undefined,
      opcoes,
      campos,
      detalharSe: opcoes.filter((o) => !SEM_DETALHE.test(o)),
    }
  })
}

function assinatura(texto: string): string {
  let h = 5381
  for (let i = 0; i < texto.length; i++) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0
  return h.toString(36)
}

/** Monta um questionário com todas as abas que têm colunas em branco para responder. */
export function gerarQuestionario(nomeDoArquivo: string, abas: Aba[]): Secretaria {
  const vistos = new Set<string>()
  const perguntas = abas.flatMap(perguntasDaAba).map((p) => {
    // O id é a chave das respostas: IDs repetidos entre abas ganham sufixo.
    let id = p.id
    for (let n = 2; vistos.has(id); n++) id = `${p.id} (${n})`
    vistos.add(id)
    return { ...p, id }
  })
  if (perguntas.length === 0) {
    throw new Error(
      'Não achei perguntas nessa planilha. Ela precisa ter uma tabela com títulos na primeira linha e pelo menos uma coluna em branco para responder.',
    )
  }
  const nome = nomeDoArquivo.replace(/\.xls[xmb]?$/i, '')
  return { slug: `planilha-${assinatura(JSON.stringify([nome, perguntas]))}`, nome, perguntas }
}
