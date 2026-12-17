// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'

describe('rascunho', () => {
  it('sobrevive a um recarregamento e some ao apagar', async () => {
    let m = await import('./rascunho')
    m.gravar('t', 'ES-01', 'resposta', 'Sim')
    vi.resetModules()
    m = await import('./rascunho')
    expect(m.ler('t')).toEqual({ 'ES-01': { resposta: 'Sim' } })
    m.apagar('t')
    vi.resetModules()
    m = await import('./rascunho')
    expect(m.ler('t')).toEqual({})
  })
})
