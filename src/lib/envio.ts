import type { Secretaria } from '@/content/tipos'
import { resumoDa, tabelaDe, type Respostas } from './csv'

/** Erro cuja mensagem pode ir para a tela. */
export class EnvioInvalido extends Error {}

export type Envio = { protocolo: string; slug: string; nome: string; contato: string; respostas: Respostas }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

export function lerEnvio(bruto: unknown): Envio {
  if (!ehObjeto(bruto)) throw new EnvioInvalido('Confira as respostas e tente de novo.')
  const { protocolo, slug, respostas } = bruto
  if (typeof protocolo !== 'string' || !UUID.test(protocolo) || typeof slug !== 'string' || !ehObjeto(respostas)) {
    throw new EnvioInvalido('Confira as respostas e tente de novo.')
  }
  const nome = typeof bruto.nome === 'string' ? bruto.nome.trim() : ''
  const contato = typeof bruto.contato === 'string' ? bruto.contato.trim() : ''
  if (!nome) throw new EnvioInvalido('Escreva o seu nome.')
  if (nome.length > 160 || contato.length > 254) throw new EnvioInvalido('O nome ou o contato está longo demais.')

  const limpas: Respostas = Object.create(null)
  for (const [pergunta, campos] of Object.entries(respostas)) {
    if (!ehObjeto(campos)) throw new EnvioInvalido('Confira as respostas e tente de novo.')
    const linha: Record<string, string> = Object.create(null)
    for (const [campo, valor] of Object.entries(campos)) {
      if (typeof valor !== 'string' || valor.length > 10_000) throw new EnvioInvalido('Uma das respostas está longa demais.')
      linha[campo] = valor
    }
    limpas[pergunta] = linha
  }
  return { protocolo, slug, nome, contato, respostas: limpas }
}

/** Confere as respostas contra as perguntas do servidor e devolve só o que pertence a elas. */
export function tabelaParaGravar(secretaria: Secretaria, respostas: Respostas): string[][] {
  for (const p of secretaria.perguntas) {
    const r = Object.hasOwn(respostas, p.id) ? respostas[p.id] : {}
    if (!resumoDa(p, r) || (p.opcoes.length > 0 && !p.opcoes.includes(r.resposta))) {
      throw new EnvioInvalido('Responda todas as perguntas antes de enviar.')
    }
  }
  return tabelaDe(secretaria, respostas)
}
