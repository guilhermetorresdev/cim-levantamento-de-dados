import { describe, expect, it } from 'vitest'
import { PlanilhaInvalida, validarNome, validarPerguntas } from './planilhas'

const pergunta = {
  id: 'A-1',
  tema: 'Tema',
  dado: 'Dado',
  pergunta: 'Tem?',
  opcoes: ['Sim', 'Não'],
  detalharSe: ['Sim'],
  campos: [{ id: 'c:Fonte', rotulo: 'Fonte', tipo: 'texto' }],
}

describe('validação do que chega do navegador', () => {
  it('aceita um questionário gerado e descarta propriedades extras', () => {
    const [p] = validarPerguntas([{ ...pergunta, html: '<script>' }])
    expect(p).toMatchObject(pergunta)
    expect(p).not.toHaveProperty('html')
  })

  it.each([null, {}, [], [null], [{ ...pergunta, opcoes: 'Sim' }], [{ ...pergunta, campos: [{ id: 'x', rotulo: 'x', tipo: 'arquivo' }] }]])(
    'recusa %j',
    (bruto) => {
      expect(() => validarPerguntas(bruto)).toThrow(PlanilhaInvalida)
    },
  )

  it('limpa o nome e recusa vazio ou longo demais', () => {
    expect(validarNome('  Saúde   2026 ')).toBe('Saúde 2026')
    expect(() => validarNome('   ')).toThrow(PlanilhaInvalida)
    expect(() => validarNome('a'.repeat(81))).toThrow(PlanilhaInvalida)
  })
})
