import { getCloudflareContext } from '@opennextjs/cloudflare'
import type { Campo, Pergunta, Secretaria } from '@/content/tipos'
import { EXTENSOES, ehExcel } from './excel'

/** Só o que usamos do `R2Bucket`. */
type Balde = {
  get(chave: string): Promise<{ body: ReadableStream; json<T>(): Promise<T> } | null>
  delete(chave: string): Promise<void>
  put(chave: string, valor: string | ArrayBuffer, opcoes?: { customMetadata?: Record<string, string> }): Promise<unknown>
  list(opcoes: { prefix: string; cursor?: string; include: ['customMetadata'] }): Promise<{
    objects: { key: string; uploaded: Date; customMetadata?: Record<string, string> }[]
    truncated: boolean
    cursor?: string
  }>
}

export type PlanilhaSalva = Secretaria & { arquivo: string }
export type ItemSalvo = { slug: string; nome: string }

export const TAMANHO_MAXIMO = 5 * 1024 * 1024
const PREFIXO = 'questionarios/'
// Marca de "tirada do site pelo painel". O arquivo e o questionário continuam guardados.
const OCULTAS = 'ocultas/'
const SLUG = /^planilha-[0-9a-f]{24}$/

/** Erro cuja mensagem pode ir para a tela. */
export class PlanilhaInvalida extends Error {}

async function balde(): Promise<Balde> {
  const { env } = await getCloudflareContext({ async: true })
  const b = (env as unknown as { PLANILHAS?: Balde }).PLANILHAS
  if (!b) throw new Error('binding PLANILHAS ausente')
  return b
}

function texto(v: unknown, max = 5000): string {
  if (typeof v !== 'string' || v.length > max) throw new PlanilhaInvalida('As perguntas dessa planilha são inválidas.')
  return v
}

function lista<T>(v: unknown, max: number, item: (x: unknown) => T): T[] {
  if (!Array.isArray(v) || v.length > max) throw new PlanilhaInvalida('As perguntas dessa planilha são inválidas.')
  return v.map(item)
}

function objeto(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new PlanilhaInvalida('As perguntas dessa planilha são inválidas.')
  return v as Record<string, unknown>
}

const opcoes = (v: unknown) => lista(v, 500, (x) => texto(x))

/** O questionário chega do navegador: reconstrói campo a campo, descartando o resto. */
export function validarPerguntas(bruto: unknown): Pergunta[] {
  const perguntas = lista(bruto, 2000, (x): Pergunta => {
    const p = objeto(x)
    return {
      id: texto(p.id),
      tema: texto(p.tema),
      dado: texto(p.dado),
      pergunta: texto(p.pergunta),
      contexto: p.contexto === undefined ? undefined : texto(p.contexto, 50_000),
      opcoes: opcoes(p.opcoes),
      detalharSe: opcoes(p.detalharSe),
      campos: lista(p.campos, 200, (y): Campo => {
        const c = objeto(y)
        const tipo = c.tipo
        if (tipo !== 'texto' && tipo !== 'texto-longo' && tipo !== 'lista') {
          throw new PlanilhaInvalida('As perguntas dessa planilha são inválidas.')
        }
        return { id: texto(c.id), rotulo: texto(c.rotulo), tipo, opcoes: c.opcoes === undefined ? undefined : opcoes(c.opcoes) }
      }),
    }
  })
  if (perguntas.length === 0) throw new PlanilhaInvalida('Essa planilha não tem perguntas.')
  return perguntas
}

export function validarNome(bruto: unknown): string {
  const nome = typeof bruto === 'string' ? bruto.replace(/\s+/g, ' ').trim() : ''
  if (!nome) throw new PlanilhaInvalida('Escreva o nome que vai aparecer no menu.')
  if (nome.length > 80) throw new PlanilhaInvalida('O nome pode ter até 80 letras.')
  return nome
}

export async function salvarPlanilha(nome: string, perguntas: Pergunta[], arquivo: File): Promise<string> {
  if (!ehExcel(arquivo.name)) throw new PlanilhaInvalida(`O arquivo precisa ser ${EXTENSOES.join(', ')}.`)
  if (arquivo.size > TAMANHO_MAXIMO) throw new PlanilhaInvalida('Essa planilha tem mais de 5 MB. Anexe uma menor.')

  const resumo = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([nome, perguntas])))
  const hex = Array.from(new Uint8Array(resumo), (b) => b.toString(16).padStart(2, '0')).join('')
  const slug = `planilha-${hex.slice(0, 24)}`

  const b = await balde()
  // Mesmo nome e mesmas perguntas dão o mesmo endereço: nunca sobrescreve o que já foi publicado.
  if (await b.get(OCULTAS + slug)) throw new PlanilhaInvalida('Essa planilha foi tirada do site pela equipe.')
  if (await b.get(PREFIXO + slug)) return slug

  await b.put(`arquivos/${slug}`, await arquivo.arrayBuffer())
  // O questionário é gravado por último: só aparece no menu com o arquivo já salvo.
  const salva: PlanilhaSalva = { slug, nome, perguntas, arquivo: arquivo.name.slice(-200) }
  await b.put(PREFIXO + slug, JSON.stringify(salva), { customMetadata: { nome: encodeURIComponent(nome) } })
  return slug
}

async function chaves(b: Balde, prefixo: string) {
  const objetos = []
  let cursor: string | undefined
  do {
    const pagina = await b.list({ prefix: prefixo, cursor, include: ['customMetadata'] })
    objetos.push(...pagina.objects)
    cursor = pagina.truncated ? pagina.cursor : undefined
  } while (cursor)
  return objetos
}

/** Todas as planilhas salvas, inclusive as tiradas do site. Só o painel usa. */
export async function listarTodas(): Promise<(ItemSalvo & { oculta: boolean })[]> {
  const b = await balde()
  const [objetos, marcas] = await Promise.all([chaves(b, PREFIXO), chaves(b, OCULTAS)])
  const ocultas = new Set(marcas.map((o) => o.key.slice(OCULTAS.length)))
  return objetos
    // Renomear regrava o objeto: `criada` guarda a data original, para o menu não mudar de ordem.
    .sort((x, y) => (Number(x.customMetadata?.criada) || x.uploaded.getTime()) - (Number(y.customMetadata?.criada) || y.uploaded.getTime()))
    .map((o) => {
      const slug = o.key.slice(PREFIXO.length)
      return { slug, nome: o.customMetadata?.nome ? decodeURIComponent(o.customMetadata.nome) : slug, oculta: ocultas.has(slug) }
    })
}

/** Itens do menu, do mais antigo para o mais novo. Falha do armazenamento não derruba o portal. */
export async function listarPlanilhas(): Promise<ItemSalvo[]> {
  try {
    return (await listarTodas()).filter((p) => !p.oculta).map(({ slug, nome }) => ({ slug, nome }))
  } catch (e) {
    console.error('não foi possível listar as planilhas', e)
    return []
  }
}

/** Planilha visível no site, ou `null` se não existe ou foi tirada. */
export async function buscarPlanilha(slug: string): Promise<PlanilhaSalva | null> {
  if (!SLUG.test(slug)) return null
  const b = await balde()
  if (await b.get(OCULTAS + slug)) return null
  const o = await b.get(PREFIXO + slug)
  return o ? o.json<PlanilhaSalva>() : null
}

/** Tira do site ou coloca de volta. Devolve `false` se a planilha não existe. */
export async function definirVisibilidade(slug: string, visivel: boolean): Promise<boolean> {
  if (!SLUG.test(slug)) return false
  const b = await balde()
  if (!(await b.get(PREFIXO + slug))) return false
  if (visivel) await b.delete(OCULTAS + slug)
  else await b.put(OCULTAS + slug, '')
  return true
}

/** Muda o nome que aparece no site. O endereço continua o mesmo. Devolve `false` se a planilha não existe. */
export async function renomear(slug: string, nome: string): Promise<boolean> {
  if (!SLUG.test(slug)) return false
  const b = await balde()
  const o = await b.get(PREFIXO + slug)
  if (!o) return false
  const atual = (await chaves(b, PREFIXO + slug))[0]
  const criada = atual?.customMetadata?.criada ?? String(atual?.uploaded.getTime() ?? Date.now())
  const salva: PlanilhaSalva = { ...(await o.json<PlanilhaSalva>()), nome }
  await b.put(PREFIXO + slug, JSON.stringify(salva), { customMetadata: { nome: encodeURIComponent(nome), criada } })
  return true
}

export async function abrirArquivo(slug: string): Promise<{ nome: string; corpo: ReadableStream } | null> {
  const planilha = await buscarPlanilha(slug)
  if (!planilha) return null
  const o = await (await balde()).get(`arquivos/${slug}`)
  return o ? { nome: planilha.arquivo, corpo: o.body } : null
}
