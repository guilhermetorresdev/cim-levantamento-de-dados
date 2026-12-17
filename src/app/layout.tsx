import type { Metadata } from 'next'
import { Karla, Montserrat } from 'next/font/google'
import './globals.css'
import PortalFooter from '@shared/ui/layout/PortalFooter'
import { SCRIPT_PREFERENCIAS, VLibras } from '@shared/ui/portal'
import CabecalhoDoPortal from '@/components/layout/CabecalhoDoPortal'
import { PORTAL, urlDoSite } from '@/lib/config'

const karla = Karla({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-karla',
})

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-montserrat',
})

// O menu lista as planilhas salvas no site, que mudam sem novo build.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `${PORTAL.nome} — Prefeitura de Betim`,
  description: PORTAL.descricao,
  metadataBase: new URL(urlDoSite()),
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Aplica contraste e tamanho de texto antes da primeira pintura. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_PREFERENCIAS }} />
      </head>
      <body
        className={`${karla.variable} ${montserrat.variable} flex min-h-screen flex-col font-sans antialiased`}
        suppressHydrationWarning
      >
        {/* Saltos de navegação (eMAG / WCAG 2.2 SC 2.4.1). */}
        <div className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:z-50 focus-within:flex focus-within:flex-col focus-within:gap-2 focus-within:p-3 sm:focus-within:flex-row">
          <a
            href="#conteudo"
            className="rounded-kit bg-portal-accent-strong px-4 py-2 font-semibold text-white"
          >
            Ir para o conteúdo
          </a>
          <a
            href="#menu-principal"
            className="rounded-kit bg-portal-accent-strong px-4 py-2 font-semibold text-white"
          >
            Ir para o menu
          </a>
        </div>

        <VLibras />
        <CabecalhoDoPortal />

        <main id="conteudo" tabIndex={-1} className="flex-1 bg-betim-gray-50">
          {children}
        </main>

        <PortalFooter
          portalName={PORTAL.nome}
          description={PORTAL.descricao}
          cityLogoSrc="/logo/betim-logo-branca.png"
          betaLogoSrc="/logo/fundacaobeta-logo-horizontal-branco.png"
          // Sem crédito de órgão: o portal atende várias secretarias.
          supporters={[]}
        />
      </body>
    </html>
  )
}
