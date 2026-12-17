export type Campo = {
  id: string
  rotulo: string
  tipo: 'texto' | 'texto-longo' | 'lista'
  opcoes?: readonly string[]
}

export type Pergunta = {
  id: string
  tema: string
  /** O dado ou indicador de que se fala. */
  dado: string
  /** A pergunta, como aparece em destaque na tela. */
  pergunta: string
  /** Informação de apoio (o que o CIM já mostra, fonte usada etc.). */
  contexto?: string
  opcoes: readonly string[]
  campos: readonly Campo[]
  /** Respostas que abrem os campos de detalhe. */
  detalharSe: readonly string[]
}

export type Secretaria = {
  slug: string
  nome: string
  perguntas: readonly Pergunta[]
}
