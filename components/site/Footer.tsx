import Link from 'next/link'
import { cn } from '@/lib/utils'

const site = [
  ['Work', '/#work'],
  ['Lab', '/lab'],
  ['SEO services', '/seo'],
  ['Writing', '/blog'],
  ['Docs', '/docs'],
] as const

const elsewhere = [
  ['GitHub', 'https://github.com/devin-voegele/'],
  ['LinkedIn', 'https://www.linkedin.com/in/devin-voegele-2a5989293'],
  ['Instagram', 'https://www.instagram.com/devinvoe/'],
] as const

export function Footer({ onViolet = false }: { onViolet?: boolean }) {
  return (
    <footer className={cn('px-gutter pb-8 pt-10 text-[0.95rem]', onViolet ? 'text-white' : 'text-mist')}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-5">
        <p>© {new Date().getFullYear()} Devin Vögele. Developer &amp; creative technologist, Switzerland.</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {site.map(([label, href]) => (
            <li key={href}>
              <Link href={href} className="tlink">{label}</Link>
            </li>
          ))}
          {elsewhere.map(([label, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="tlink">{label}</a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
