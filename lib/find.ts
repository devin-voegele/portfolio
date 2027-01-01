import { flatDocs } from './docs'
import { posts } from './posts'
import { EMAIL, projects, STUDIO } from './projects'
import { stack } from './stack'

/** Everything the finder knows, built from the same lists the pages use. */
export interface Entry {
  title: string
  kind: 'Project' | 'Post' | 'Docs' | 'Page' | 'Tool' | 'Contact'
  desc: string
  href: string
  /** searched like the title, but worth less */
  tags: string[]
  /** projects: shown instead of the description when that is what matched */
  uses?: string[]
}

const entries: Entry[] = [
  ...projects.flatMap((p): Entry[] =>
    p.href ? [{ title: p.title, kind: 'Project', desc: p.desc, href: p.href, tags: [...p.stack, p.title.replace(/\s/g, ''), 'project', 'work', 'projekt'], uses: p.stack }] : [],
  ),
  { title: 'Contact', kind: 'Contact', desc: 'Tell me what you are building.', href: '/#contact', tags: ['hire', 'work with me', 'message', 'freelance', 'kontakt', 'job'] },
  { title: 'Email', kind: 'Contact', desc: EMAIL, href: `mailto:${EMAIL}`, tags: ['mail', 'write', 'address'] },
  { title: 'GitHub', kind: 'Contact', desc: 'github.com/devin-voegele', href: 'https://github.com/devin-voegele/', tags: ['code', 'source', 'repo'] },
  { title: 'LinkedIn', kind: 'Contact', desc: 'My profile on LinkedIn.', href: 'https://www.linkedin.com/in/devin-voegele-2a5989293', tags: ['cv', 'resume', 'career', 'job'] },
  { title: 'floor13.studio', kind: 'Page', desc: 'Need a website? Straight to my web design studio.', href: STUDIO, tags: ['floor 13', 'studio', 'web design', 'webdesign', 'website', 'agency', 'hire', 'freelance'] },
  { title: 'About', kind: 'Page', desc: 'Who I am, and what I do at PwC Switzerland and UNCAPPD.', href: '/#about', tags: ['Devin Vögele', 'Voegele', 'pwc', 'bio', 'switzerland', 'über mich'] },
  { title: 'Work', kind: 'Page', desc: 'All projects, one sign each.', href: '/#work', tags: ['projects', 'portfolio', 'case studies'] },
  { title: 'Lab', kind: 'Page', desc: 'Signal Pit, a physics toy to throw things around in.', href: '/lab', tags: ['signal pit', 'physics', 'three.js', 'webgl', 'game', 'play'] },
  { title: 'SEO', kind: 'Page', desc: 'Technical SEO for Next.js sites: what I check and how I fix it.', href: '/seo', tags: ['google', 'search', 'audit', 'knowledge panel', 'service'] },
  { title: 'SEO auf Deutsch', kind: 'Page', desc: 'Die SEO-Seite auf Deutsch.', href: '/de/seo', tags: ['google', 'german', 'suche', 'schweiz'] },
  { title: 'Writing', kind: 'Page', desc: 'Notes from building all this.', href: '/blog', tags: ['blog', 'posts', 'articles', 'notes'] },
  ...posts.map((p): Entry => ({ title: p.title, kind: 'Post', desc: p.excerpt, href: `/blog/${p.slug}`, tags: [...p.tags, 'blog'] })),
  ...stack.flatMap((g) =>
    g.items.map((t): Entry => ({ title: t, kind: 'Tool', desc: `${g.title}, part of my everyday stack.`, href: '/#stack', tags: [g.title, 'stack', 'tools', 'skills'] })),
  ),
  ...flatDocs.map((d): Entry => ({
    title: d.slug ? d.title : 'Docs',
    kind: 'Docs',
    desc: d.description,
    href: d.slug ? `/docs/${d.slug}` : '/docs',
    tags: ['documentation', ...(d.slug.endsWith('homelab') ? ['Kubernetes', 'CI/CD', 'VPN', 'monitoring', 'self-hosted'] : [])],
  })),
]

// ö matches o and oe, dots and slashes do not matter: "nextjs" finds Next.js
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[./'’]/g, '')
const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean)

const index = entries.map((e) => ({
  e,
  title: fold(e.title),
  titleWords: words(e.title),
  tags: e.tags.map(fold),
  tagWords: e.tags.flatMap(words),
  desc: words(e.desc),
}))

/** edit distance, given up on once it is past `max` */
function typos(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length] <= max
}

function search(query: string, loose: boolean): Entry[] {
  const q = fold(query).trim()
  const tokens = words(query)
  if (!tokens.length) return []
  return index
    .map((x, order) => {
      let score = x.title === q ? 120 : x.title.startsWith(q) ? 60 : x.tags.includes(q) ? 25 : 0
      for (const t of tokens) {
        const s = x.titleWords.some((w) => w.startsWith(t)) ? 40
          : x.tagWords.some((w) => w.startsWith(t)) ? 22
            : t.length > 2 && x.desc.some((w) => w.startsWith(t)) ? 8
              : loose && t.length > 3 && [...x.titleWords, ...x.tagWords].some((w) => typos(t, w, t.length > 6 ? 2 : 1)) ? 5 : 0
        if (!s) return { e: x.e, score: 0, order }
        score += s
      }
      return { e: x.e, score, order }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((r) => r.e)
}

/** Spelling is only forgiven when nothing matches as typed. */
export function find(query: string, max = 6): Entry[] {
  const exact = search(query, false)
  const tokens = words(query)
  return (exact.length ? exact : search(query, true)).slice(0, max).map((e) => {
    const why = e.uses?.some((u) => words(u).some((w) => tokens.some((t) => w.startsWith(t))))
    const named = words(e.title).some((w) => tokens.some((t) => w.startsWith(t)))
    return why && !named ? { ...e, desc: `Built with ${e.uses?.join(', ')}.` } : e
  })
}
