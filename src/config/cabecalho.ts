import type {
  AcaoPrincipal,
  EixoDeMenu,
  IdentidadeDoPortal,
  ItemDeMenu,
  UtilidadeInstitucional,
} from '@shared/ui/portal'
import { SECRETARIAS } from '@/content/secretarias'
import { PORTAL } from '@/lib/config'

export const IDENTIDADE_DO_PORTAL: IdentidadeDoPortal = {
  id: PORTAL.id,
  nome: PORTAL.nome,
  href: '/',
}

export const INICIO: ItemDeMenu = {
  title: 'Início',
  href: '/',
  description: PORTAL.descricao,
}

/** Menu "Secretarias": as fixas do código seguidas das planilhas salvas no site. */
export function eixosCom(salvas: readonly { slug: string; nome: string }[]): EixoDeMenu[] {
  return [{
    title: 'Secretarias',
    items: [...SECRETARIAS, ...salvas].map((s) => ({
      title: s.nome,
      href: `/${s.slug}`,
      description: `Responder as perguntas de ${s.nome}.`,
    })),
  }]
}

export const EIXOS = eixosCom([])

export const UTILIDADES: UtilidadeInstitucional[] = [
  { label: 'Portal da Prefeitura', href: 'https://betim.mg.gov.br', externo: true },
]

export const ACAO_PRINCIPAL: AcaoPrincipal = {
  label: 'Responder',
  href: '/',
}
