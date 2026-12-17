import { getCloudflareContext } from '@opennextjs/cloudflare'
import { cookies } from 'next/headers'

// Login provisório do painel: uma senha só, no segredo `PAINEL_SENHA`, e sessão em cookie assinado com ela.
// Trocar a senha encerra todas as sessões.

type Comando = { all<T>(): Promise<{ results: T[] }>; first<T>(): Promise<T | null> }
type Env = {
  PAINEL_SENHA?: string
  RESPOSTAS_DB?: { prepare(sql: string): Comando & { bind(...valores: string[]): Comando } }
  LIMITE_ENVIO_IP?: { limit(opcoes: { key: string }): Promise<{ success: boolean }> }
}

export const COOKIE = 'painel'
export const DURACAO_S = 8 * 60 * 60
const TAMANHO_MINIMO = 8

async function env(): Promise<Env> {
  return (await getCloudflareContext({ async: true })).env as unknown as Env
}

async function assinar(senha: string, texto: string): Promise<string> {
  const codificador = new TextEncoder()
  const chave = await crypto.subtle.importKey('raw', codificador.encode(senha), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = await crypto.subtle.sign('HMAC', chave, codificador.encode(texto))
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Comparação em tempo constante. */
function iguais(a: string, b: string): boolean {
  let diferenca = a.length ^ b.length
  for (let i = 0; i < a.length; i++) diferenca |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0)
  return diferenca === 0
}

export async function criarSessao(senha: string, agora = Date.now()): Promise<string> {
  const expira = String(agora + DURACAO_S * 1000)
  return `${expira}.${await assinar(senha, `sessao:${expira}`)}`
}

export async function sessaoValida(senha: string, token: string | undefined, agora = Date.now()): Promise<boolean> {
  const [expira, mac, ...resto] = (token ?? '').split('.')
  if (!expira || !mac || resto.length || !/^\d+$/.test(expira) || Number(expira) <= agora) return false
  return iguais(mac, await assinar(senha, `sessao:${expira}`))
}

/** A senha configurada, ou `null`: sem senha (ou com uma curta demais) o painel fica fechado. */
export async function senhaDoPainel(): Promise<string | null> {
  const senha = (await env()).PAINEL_SENHA ?? ''
  return senha.length >= TAMANHO_MINIMO ? senha : null
}

export async function estaLogado(): Promise<boolean> {
  const senha = await senhaDoPainel()
  return !!senha && sessaoValida(senha, (await cookies()).get(COOKIE)?.value)
}

export async function tentarEntrar(tentativa: string, ip: string): Promise<'ok' | 'errada' | 'muitas' | 'fechado'> {
  const senha = await senhaDoPainel()
  const limitador = (await env()).LIMITE_ENVIO_IP
  if (!senha || !limitador) return 'fechado'
  if (!(await limitador.limit({ key: `painel:${ip}` })).success) return 'muitas'
  // Compara os MACs, para o tempo não depender do tamanho da senha.
  return iguais(await assinar(senha, `login:${tentativa}`), await assinar(senha, `login:${senha}`)) ? 'ok' : 'errada'
}

// O D1 grava em UTC.
export const quando = (utc: string) =>
  new Date(`${utc.replace(' ', 'T')}Z`).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })

/** Prazo de guarda: 2 anos a partir do recebimento. Roda a cada envio e a cada leitura do painel. */
async function apagarVencidas() {
  await (await banco()).prepare("DELETE FROM respostas WHERE recebida_em < datetime('now', '-2 years') RETURNING protocolo").all()
}

export type Situacao = { slug: string; envios: number; ultimo: string }

export async function situacaoPorQuestionario(): Promise<Situacao[]> {
  await apagarVencidas()
  const { results } = await (await banco())
    .prepare('SELECT slug, count(*) AS envios, max(recebida_em) AS ultimo FROM respostas GROUP BY slug')
    .all<Situacao>()
  return results
}

export type Recebida = { protocolo: string; secretaria: string; nome: string; contato: string; tabela: string[][]; recebida_em: string }
type Linha = Omit<Recebida, 'tabela'> & { tabela: string }

const CAMPOS = 'protocolo, secretaria, nome, contato, tabela, recebida_em'
const abrir = (l: Linha): Recebida => ({ ...l, tabela: JSON.parse(l.tabela) as string[][] })

async function banco() {
  const db = (await env()).RESPOSTAS_DB
  if (!db) throw new Error('binding RESPOSTAS_DB ausente')
  return db
}

export async function listarRecebidas(): Promise<Recebida[]> {
  await apagarVencidas()
  const { results } = await (await banco()).prepare(`SELECT ${CAMPOS} FROM respostas ORDER BY recebida_em DESC`).all<Linha>()
  return results.map(abrir)
}

export async function buscarRecebida(protocolo: string): Promise<Recebida | null> {
  const linha = await (await banco()).prepare(`SELECT ${CAMPOS} FROM respostas WHERE protocolo = ? AND recebida_em >= datetime('now', '-2 years')`).bind(protocolo).first<Linha>()
  return linha ? abrir(linha) : null
}
