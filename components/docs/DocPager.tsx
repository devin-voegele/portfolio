'use client'

import Link from 'next/link'
import type { DocPage } from '@/lib/docs'
import { useDocsBase, docHref } from '@/components/docs/DocsBase'

export function DocPager({ prev, next }: { prev?: DocPage; next?: DocPage }) {
  const base = useDocsBase()
  if (!prev && !next) return null
  const link = (p: DocPage, label: string, right = false) => (
    <Link href={docHref(base, p.slug)} className={`group block py-5 no-underline ${right ? 'ml-auto text-right' : ''}`}>
      <span className="block text-[0.95rem] text-mist">{label}</span>
      <span className="mt-0.5 block text-lg font-semibold transition-colors duration-150 group-hover:text-straw">{p.title}</span>
    </Link>
  )
  return (
    <nav aria-label="Previous and next page" className="mt-14 flex justify-between gap-8 border-t border-[var(--line)]">
      {prev && link(prev, 'Previous')}
      {next && link(next, 'Next', true)}
    </nav>
  )
}
