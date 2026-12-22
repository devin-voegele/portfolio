import type { Metadata } from 'next'

type PageSeo = {
  /** Page part only — the root title template appends " | Devin Vögele". */
  title: string
  description: string
  /** Path ("/blog/x") or absolute URL; resolved against metadataBase. */
  path: string
  type?: 'website' | 'article'
  publishedTime?: string
  tags?: string[]
  /** OpenGraph locale, e.g. 'de_CH'. Defaults to en_US. */
  locale?: string
  /** hreflang alternates: { en: '/seo', de: '/de/seo', 'x-default': '/seo' }. */
  languages?: Record<string, string>
}

/** Root app/opengraph-image.tsx — must be re-attached, or pages with their own openGraph ship no image. */
export const DEFAULT_OG = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'Devin Vögele - Developer & Creative Technologist',
}

export const SITE = 'https://www.voegele.dev'

/** Last time what the homepage says really changed (schema and sitemap). */
export const HOME_UPDATED = '2026-12-22'

/** JSON-LD for a script tag; a "<" in the data must not be able to close it. */
export const ld = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') })

export const breadcrumbs = (...trail: [name: string, path: string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
})

/**
 * Next merges `openGraph` shallowly: a page with none inherits the homepage's
 * (url, title, type), a page with one replaces it entirely. So every page sets
 * its own through this helper, which keeps siteName/locale in one place.
 */
export function pageMetadata(p: PageSeo): Metadata {
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: p.path, ...(p.languages && { languages: p.languages }) },
    openGraph: {
      type: p.type ?? 'website',
      url: p.path,
      siteName: 'Devin Vögele',
      locale: p.locale ?? 'en_US',
      title: p.title,
      description: p.description,
      images: [DEFAULT_OG],
      ...(p.type === 'article' && { publishedTime: p.publishedTime, tags: p.tags }),
    },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description, images: [DEFAULT_OG.url] },
  }
}
