import type { Respostas } from './csv'

const VAZIO: Respostas = {}
const ouvintes = new Set<() => void>()
const memoria = new Map<string, Respostas>()

const chave = (slug: string) => `levantamento:${slug}`

export function ler(slug: string): Respostas {
  const emMemoria = memoria.get(slug)
  if (emMemoria) return emMemoria
  let valor = VAZIO
  try {
    const bruto: unknown = JSON.parse(window.localStorage.getItem(chave(slug)) ?? 'null')
    if (bruto && typeof bruto === 'object' && !Array.isArray(bruto)) valor = bruto as Respostas
  } catch {
    // sem localStorage ou conteúdo inválido: começa vazio
  }
  memoria.set(slug, valor)
  return valor
}

export const lerNoServidor = () => VAZIO

export function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

export function gravar(slug: string, pergunta: string, campo: string, valor: string) {
  const atual = ler(slug)
  const novo = { ...atual, [pergunta]: { ...atual[pergunta], [campo]: valor } }
  memoria.set(slug, novo)
  try {
    window.localStorage.setItem(chave(slug), JSON.stringify(novo))
  } catch {
    // modo privado: vale só enquanto a aba estiver aberta
  }
  ouvintes.forEach((o) => o())
}

/** O que já foi enviado deste questionário: evita duplicar ao recarregar e permite corrigir. */
export type EnvioFeito = { protocolo: string; nome: string; contato: string; respostas: string }

const chaveDoEnvio = (slug: string) => `levantamento-envio:${slug}`

export function lerEnvioFeito(slug: string): EnvioFeito | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(chaveDoEnvio(slug)) ?? 'null') as EnvioFeito | null
    return v && [v.protocolo, v.nome, v.contato, v.respostas].every((x) => typeof x === 'string') ? v : null
  } catch {
    return null
  }
}

export function guardarEnvio(slug: string, envio: EnvioFeito) {
  try {
    window.localStorage.setItem(chaveDoEnvio(slug), JSON.stringify(envio))
  } catch {
    // modo privado: vale só enquanto a tela estiver aberta
  }
}

export function apagar(slug: string) {
  memoria.set(slug, VAZIO)
  try {
    window.localStorage.removeItem(chaveDoEnvio(slug))
    window.localStorage.removeItem(chave(slug))
  } catch {
    // nada a apagar
  }
  ouvintes.forEach((o) => o())
}
