import type { MetadataRoute } from 'next'
import { SECRETARIAS } from '@/content/secretarias'
import { urlDoSite } from '@/lib/config'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = urlDoSite()
  return [{ url: base }, ...SECRETARIAS.map((s) => ({ url: `${base}/${s.slug}` }))]
}
