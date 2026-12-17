import Link from 'next/link'
import { Section } from '@shared/ui'

// O `Button` do DS é <button>, sem `href`: o link usa as mesmas medidas (alvo
// de 44px) com tokens.
const LINK_PRIMARIO =
  'inline-flex min-h-[44px] items-center rounded-betim bg-portal-accent-strong px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-portal-accent'

export default function NaoEncontrada() {
  return (
    <Section title="Página não encontrada" spacing="loose">
      <p className="mb-6 text-base">O endereço pode ter mudado ou a página ainda não existe.</p>
      <Link href="/" className={LINK_PRIMARIO}>
        Voltar para o início
      </Link>
    </Section>
  )
}
