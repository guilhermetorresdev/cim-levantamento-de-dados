import type { MetadataRoute } from 'next'

/** Formulário interno das secretarias: fora dos buscadores. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } }
}
