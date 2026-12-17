import { expect, it } from 'vitest'
import { nomesDaLista } from './participantes'

it('lê um nome por linha, sem repetidos nem linhas em branco', () => {
  expect(nomesDaLista('  Saúde \r\n\nEducação\nSaúde\n   ')).toEqual(['Saúde', 'Educação'])
})
