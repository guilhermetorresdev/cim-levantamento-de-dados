import { afterEach, describe, expect, it, vi } from 'vitest'
import { urlDoSite } from './config'

describe('urlDoSite', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('usa o padrão sem a variável', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    expect(urlDoSite()).toBe('https://relatorios.3106705.xyz')
  })

  it('tira a barra do fim', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://exemplo.test/')
    expect(urlDoSite()).toBe('https://exemplo.test')
  })
})
