import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { SECRETARIAS } from '@/content/secretarias'
import { ACAO_PRINCIPAL, EIXOS, IDENTIDADE_DO_PORTAL, INICIO, UTILIDADES, eixosCom } from './cabecalho'

/** Contrato do cabeçalho: todo href interno leva a uma rota que existe no disco. */
const APP = path.resolve(__dirname, '../app')

function rotasDoDisco(dir = APP, prefixo = ''): string[] {
  const rotas: string[] = []
  if (fs.existsSync(path.join(dir, 'page.tsx'))) rotas.push(prefixo === '' ? '/' : prefixo)
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) rotas.push(...rotasDoDisco(path.join(dir, e.name), `${prefixo}/${e.name}`))
  }
  return rotas
}

const interno = (href: string) => !/^https?:\/\//.test(href)
const destinos = [
  INICIO.href,
  ...EIXOS.flatMap((e) => e.items.map((i) => i.href)),
  ...UTILIDADES.map((u) => u.href),
  ACAO_PRINCIPAL.href,
]

describe('cabeçalho', () => {
  it('tem a home e a rota dinâmica das secretarias', () => {
    expect(rotasDoDisco().sort()).toEqual(['/', '/[secretaria]', '/painel', '/planilha'])
  })

  it('declara o id e o nome deste portal', () => {
    expect(IDENTIDADE_DO_PORTAL.id).toBe('relatorios')
    expect(IDENTIDADE_DO_PORTAL.nome).toBe('Levantamento de dados')
  })

  it('aponta todo href interno para uma rota que existe', () => {
    const existentes = ['/', '/planilha', ...SECRETARIAS.map((s) => `/${s.slug}`)]
    expect(destinos.filter(interno).filter((h) => !existentes.includes(h))).toEqual([])
  })

  it('põe as planilhas salvas no menu Secretarias, depois das fixas', () => {
    const [eixo] = eixosCom([{ slug: 'planilha-abc', nome: 'Saúde' }])
    expect(eixo.title).toBe('Secretarias')
    expect(eixo.items.at(-1)).toMatchObject({ title: 'Saúde', href: '/planilha-abc' })
  })

  it('manda todo destino externo por https', () => {
    const externos = destinos.filter((h) => !interno(h))
    expect(externos.length).toBeGreaterThan(0)
    for (const h of externos) expect(h).toMatch(/^https:\/\//)
  })

  it('monta os saltos, o VLibras e o script de preferências', () => {
    const layout = fs.readFileSync(path.join(APP, 'layout.tsx'), 'utf8')
    for (const trecho of ['href="#conteudo"', 'href="#menu-principal"', 'id="conteudo"', '<VLibras />', 'SCRIPT_PREFERENCIAS']) {
      expect(layout).toContain(trecho)
    }
  })
})
