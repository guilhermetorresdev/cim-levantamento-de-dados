import { getCloudflareContext } from '@opennextjs/cloudflare'

type Comando = { all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
type Banco = { prepare(sql: string): Comando & { bind(...valores: string[]): Comando } }

export type Participante = { nome: string; slug: string }

async function banco(): Promise<Banco> {
  const db = ((await getCloudflareContext({ async: true })).env as unknown as { RESPOSTAS_DB?: Banco }).RESPOSTAS_DB
  if (!db) throw new Error('binding RESPOSTAS_DB ausente')
  return db
}

/** Um nome por linha, sem repetidos nem linhas em branco. */
export function nomesDaLista(texto: string): string[] {
  const nomes = texto.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim().slice(0, 160))
  return [...new Set(nomes.filter(Boolean))].slice(0, 200)
}

export async function listarParticipantes(): Promise<Participante[]> {
  return (await (await banco()).prepare('SELECT nome, slug FROM participantes ORDER BY nome').all<Participante>()).results
}

export async function adicionar(nomes: string[]) {
  const db = await banco()
  for (const nome of nomes) await db.prepare('INSERT OR IGNORE INTO participantes (nome) VALUES (?)').bind(nome).run()
}

export async function vincular(nome: string, slug: string) {
  await (await banco()).prepare('UPDATE participantes SET slug = ? WHERE nome = ?').bind(slug, nome).run()
}

export async function remover(nome: string) {
  await (await banco()).prepare('DELETE FROM participantes WHERE nome = ?').bind(nome).run()
}
