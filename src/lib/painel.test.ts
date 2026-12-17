import { describe, expect, it } from 'vitest'
import { DURACAO_S, criarSessao, sessaoValida } from './painel'

const senha = 'senha-de-teste-123'

describe('sessão do painel', () => {
  it('vale com a mesma senha, dentro do prazo', async () => {
    expect(await sessaoValida(senha, await criarSessao(senha, 1000), 2000)).toBe(true)
  })

  it('expira', async () => {
    expect(await sessaoValida(senha, await criarSessao(senha, 1000), 1000 + DURACAO_S * 1000)).toBe(false)
  })

  it('cai quando a senha muda', async () => {
    expect(await sessaoValida('outra-senha-12345', await criarSessao(senha, 1000), 2000)).toBe(false)
  })

  it('não aceita prazo adulterado nem cookie inventado', async () => {
    const [, mac] = (await criarSessao(senha, 1000)).split('.')
    for (const token of [`99999999999999.${mac}`, 'qualquer', '', undefined]) {
      expect(await sessaoValida(senha, token, 2000)).toBe(false)
    }
  })
})
