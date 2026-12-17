import type { Pergunta, Secretaria } from '@/content/tipos'

/** `{ [idDaPergunta]: { resposta, [idDoCampo]: valor } }` */
export type Respostas = Record<string, Record<string, string>>

/** Campo opcional que aparece quando a resposta é "Não sei". */
export const CONTATO = { id: 'contato', rotulo: 'Contato de quem tem o dado' }
export const naoSabe = (resposta = '') => /^n[ãa]o sei$/i.test(resposta.trim())

/** A caixa de contato do "Não sei" só aparece se a pergunta já não estiver mostrando um campo de contato. */
export function pedeContato(p: Pergunta, r: Record<string, string>): boolean {
  return naoSabe(r.resposta) && !(mostraCampos(p, r) && p.campos.some((campo) => campo.id === CONTATO.id))
}

/** Como a opção aparece na tela. O valor gravado e exportado continua o da planilha. */
export const rotuloDaOpcao = (opcao: string) => (opcao === 'Parcial' ? 'Só uma parte' : opcao)

/** Pergunta sem opções mostra os campos sempre; com opções, só nas respostas que pedem detalhe. */
export function mostraCampos(p: Pergunta, r: Record<string, string>): boolean {
  return p.opcoes.length === 0 || p.detalharSe.includes(r.resposta ?? '')
}

/** O que mostrar como resposta na tela de conferência; vazio = não respondida. */
export function resumoDa(p: Pergunta, r: Record<string, string> = {}): string {
  if (p.opcoes.length) return r.resposta ?? ''
  return p.campos.map((c) => r[c.id]?.trim()).filter(Boolean).join(' · ')
}

/** Cabeçalho e uma linha por pergunta. É o conteúdo comum ao CSV e ao Excel. */
export function tabelaDe(secretaria: Secretaria, respostas: Respostas): string[][] {
  const colunas = new Map<string, string>()
  for (const p of secretaria.perguntas) {
    for (const c of p.campos) if (!colunas.has(c.id)) colunas.set(c.id, c.rotulo)
  }
  const comContato = secretaria.perguntas.some((p) => p.opcoes.some(naoSabe))
  const linhas = [['ID', 'Tema', 'Dado', 'Resposta', ...colunas.values(), ...(comContato ? [CONTATO.rotulo] : [])]]
  for (const p of secretaria.perguntas) {
    const r = respostas[p.id] ?? {}
    const detalha = mostraCampos(p, r)
    linhas.push([
      p.id,
      p.tema,
      p.dado,
      r.resposta ?? '',
      ...[...colunas.keys()].map((id) =>
        detalha && p.campos.some((c) => c.id === id) ? (r[id] ?? '') : '',
      ),
      ...(comContato ? [pedeContato(p, r) ? (r[CONTATO.id] ?? '') : ''] : []),
    ])
  }
  return linhas
}

/** Junta as tabelas de vários envios numa só, alinhando as colunas pelo título. */
export function juntarTabelas(cabecalhoAntes: string[], envios: { antes: string[]; tabela: string[][] }[]): string[][] {
  const colunas = [...new Set(envios.flatMap((e) => e.tabela[0] ?? []))]
  const linhas = envios.flatMap(({ antes, tabela: [titulos = [], ...corpo] }) =>
    corpo.map((linha) => [...antes, ...colunas.map((col) => (titulos.includes(col) ? (linha[titulos.indexOf(col)] ?? '') : ''))]),
  )
  return [[...cabecalhoAntes, ...colunas], ...linhas]
}

function celula(valor: string): string {
  // Excel executa como fórmula o que começa com = + - @ (ou tab/CR): o apóstrofo neutraliza.
  const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor
  return `"${seguro.replace(/"/g, '""')}"`
}

/** Separador `;` e BOM: é o que o Excel em pt-BR abre direto. */
export function gerarCsv(secretaria: Secretaria, respostas: Respostas): string {
  return csvDaTabela(tabelaDe(secretaria, respostas))
}

export function csvDaTabela(tabela: string[][]): string {
  return '﻿' + tabela.map((l) => l.map(celula).join(';')).join('\r\n')
}
