/** Identidade do portal: fonte única para metadados, cabeçalho e rodapé. */
export const PORTAL = {
  id: 'relatorios',
  nome: 'Levantamento de dados',
  descricao: 'Perguntas e respostas para as secretarias informarem quais dados têm para o CIM.',
} as const

const URL_PADRAO = 'https://relatorios.3106705.xyz'

/** URL pública, sem barra no fim. `NEXT_PUBLIC_SITE_URL` vence o padrão. */
export function urlDoSite(): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  return (env || URL_PADRAO).replace(/\/+$/, '')
}
