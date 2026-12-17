import { Suspense } from 'react'
import type { EixoDeMenu } from '@shared/ui/portal'
import { CabecalhoDoPortal as CabecalhoCompartilhado } from '@shared/ui/portal'
import { ACAO_PRINCIPAL, EIXOS, IDENTIDADE_DO_PORTAL, INICIO, UTILIDADES, eixosCom } from '@/config/cabecalho'
import { listarPlanilhas } from '@/lib/planilhas'

function Cabecalho({ eixos }: { eixos: EixoDeMenu[] }) {
  return (
    <CabecalhoCompartilhado
      portal={IDENTIDADE_DO_PORTAL}
      eixos={eixos}
      inicio={INICIO}
      utilidades={UTILIDADES}
      acao={ACAO_PRINCIPAL}
      comVLibras
    />
  )
}

async function CabecalhoComPlanilhas() {
  return <Cabecalho eixos={eixosCom(await listarPlanilhas())} />
}

/**
 * O cabeçalho do `@shared/ui` com o que é DESTE portal. O menu Secretarias soma as planilhas
 * salvas no site; enquanto elas carregam, aparece só com as secretarias fixas.
 *
 * `comVLibras` é `true` porque o layout raiz monta o `<VLibras />` — é o que
 * autoriza o painel de acessibilidade a anunciar o tradutor.
 */
export default function CabecalhoDoPortal() {
  return (
    <Suspense fallback={<Cabecalho eixos={EIXOS} />}>
      <CabecalhoComPlanilhas />
    </Suspense>
  )
}
