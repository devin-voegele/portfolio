import Link from 'next/link'
import { STUDIO } from '@/lib/projects'
import { cn } from '@/lib/utils'

const site = [
  ['Work', '/#work'],
  ['Lab', '/lab'],
  ['SEO services', '/seo'],
  ['Writing', '/blog'],
  ['Docs', '/docs'],
] as const

const elsewhere = [
  ['Floor 13', STUDIO],
  ['GitHub', 'https://github.com/devin-voegele/'],
  ['LinkedIn', 'https://www.linkedin.com/in/devin-voegele-2a5989293'],
  ['Instagram', 'https://www.instagram.com/devinvoe/'],
] as const

/** Easy to hit with a finger: the area around the word belongs to it too. */
const link = 'tlink relative after:absolute after:-inset-x-2 after:-inset-y-2'

export function Footer({ onViolet = false }: { onViolet?: boolean }) {
  return (
    <footer className={cn('px-gutter pb-8 pt-10 text-[0.95rem]', onViolet ? 'text-white' : 'text-mist')}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-5">
        <p>© {new Date().getFullYear()} Devin Vögele. Developer &amp; creative technologist, Switzerland.</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-4">
          {site.map(([label, href]) => (
            <li key={href}>
              <Link href={href} className={link}>{label}</Link>
            </li>
          ))}
          {elsewhere.map(([label, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer" className={link}>{label}</a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
