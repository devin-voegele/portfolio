export interface DocPage {
  slug: string // '' is the overview / index
  title: string
  description: string
  /** retired, or a shorter copy of a page that should rank instead */
  noindex?: boolean
}

export interface DocSection {
  title: string
  pages: DocPage[]
}

/**
 * Single source of truth for the docs sidebar, routing, and sitemap.
 * Each page's body lives in components/docs/content.tsx keyed by slug.
 */
export const docsNav: DocSection[] = [
  {
    title: 'Introduction',
    pages: [
      { slug: '', title: 'Overview', description: 'How voegele.dev is built: one WebGL flock, Next.js, and notes on performance, motion and SEO.' },
    ],
  },
  {
    title: 'The Site',
    pages: [
      { slug: 'architecture', title: 'Architecture', description: 'How voegele.dev is structured: the Next.js App Router, its routes and rendering, and the stack behind the site.' },
      { slug: 'the-flock', title: 'The Flock', description: 'Thousands of birds on the GPU: how the site’s one big scene works, from position textures to the wires they land on.' },
      { slug: 'performance', title: 'Performance Model', description: 'One WebGL scene at a time, sized to the machine it runs on, and paused when nobody is looking.' },
      { slug: 'liquid-glass', title: 'Liquid Glass', description: 'Retired: the translucent cards of the 2026 summer design.', noindex: true },
      { slug: 'signal-grid', title: 'Signal Grid', description: 'Retired: the dot field that used to sit behind the hero.', noindex: true },
      { slug: 'signal-pit', title: 'Signal Pit', description: 'How the Signal Pit works: a Three.js × Rapier physics sandbox that costs nothing when idle.' },
      { slug: 'motion', title: 'Motion & Scroll', description: 'GSAP, Lenis, and headlines that spread their wings: how motion on this site follows scroll and pointer.' },
      { slug: 'seo', title: 'SEO & Metadata', description: 'The JSON-LD entity graph, sitemaps, and the knowledge panel strategy behind voegele.dev.' },
    ],
  },
  {
    title: 'Projects',
    pages: [
      { slug: 'projects/formulagod', title: 'FormulaGod', description: 'Motorsport media & marketing platform.', noindex: true },
      { slug: 'projects/getmoneymap', title: 'GetMoneyMap', description: 'Personal-finance visualization platform.', noindex: true },
      { slug: 'projects/homelab', title: 'Homelab', description: 'A planned self-hosted platform lab.', noindex: true },
    ],
  },
]

export const flatDocs: DocPage[] = docsNav.flatMap((s) => s.pages)

export const getDoc = (slug: string): DocPage | undefined =>
  flatDocs.find((p) => p.slug === slug)

export const docHref = (slug: string) => (slug ? `/docs/${slug}` : '/docs')

/** Resolve a catch-all [[...slug]] param into a single slug string. */
export const slugFromParam = (slug?: string[]): string => (slug ? slug.join('/') : '')
