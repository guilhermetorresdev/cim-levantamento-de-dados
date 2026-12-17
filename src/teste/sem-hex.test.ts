import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Nenhuma cor em hex no app fora do `--portal-accent` do globals.css. Toda
 * outra cor vem dos tokens de `@shared/theme`, que o alto contraste do kit
 * consegue inverter. Molde de `apps/participa/src/teste/sem-hex.test.ts`.
 */
const SRC = path.resolve(__dirname, '..')
const GLOBALS = path.join(SRC, 'app', 'globals.css')
const HEX = /(?<![\w&/#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g

const semComentarios = (t: string) =>
  t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')

function arquivos(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return e.name === 'teste' ? [] : arquivos(p)
    return /\.(tsx?|css)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : []
  })
}

describe('cores do app', () => {
  it('não há hex de cor fora do globals.css', () => {
    const achados = arquivos(SRC)
      .filter((a) => a !== GLOBALS)
      .flatMap((a) => [...semComentarios(fs.readFileSync(a, 'utf8')).matchAll(HEX)].map((m) => `${path.relative(SRC, a)}: ${m[0]}`))
    expect(achados).toEqual([])
  })

  it('no globals.css, só o --portal-accent tem hex', () => {
    const linhas = semComentarios(fs.readFileSync(GLOBALS, 'utf8'))
      .split('\n')
      .filter((l) => l.match(HEX))
      .map((l) => l.trim())
    expect(linhas).toEqual(['--portal-accent: #2563eb;'])
  })

  it('o detector não está cego', () => {
    expect("const c = '#e11d48'; stroke: '#fff'".match(HEX)).toEqual(['#e11d48', '#fff'])
  })
})
