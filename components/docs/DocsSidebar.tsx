'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { docsNav } from '@/lib/docs'
import { cn } from '@/lib/utils'
import { Logo } from '@/components/site/Logo'
import { useDocsBase, docHref } from '@/components/docs/DocsBase'

export function DocsSidebar() {
  const base = useDocsBase()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const rel = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname
  const currentSlug = rel.replace(/^\//, '')

  const nav = (
    <nav aria-label="Docs" className="flex flex-col gap-8">
      {docsNav.map((section) => (
        <div key={section.title}>
          <p className="mb-2 font-semibold">{section.title}</p>
          <ul>
            {section.pages.map((p) => {
              const active = p.slug === currentSlug
              return (
                <li key={p.slug || 'index'}>
                  <Link
                    href={docHref(base, p.slug)}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'block py-1.5 text-[0.98rem] leading-snug no-underline transition-colors duration-150 hover:text-bone',
                      active ? 'font-medium text-violet-light' : 'text-mist',
                    )}
                  >
                    {p.title}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )

  return (
    <>
      <div className="sticky top-0 z-30 -mx-gutter border-b border-[var(--line)] bg-night px-gutter md:hidden">
        <div className="flex items-center justify-between py-3">
          <Link href={base === '' ? 'https://www.voegele.dev' : '/'} aria-label="Devin Vögele, home" className="-m-2 p-2"><Logo size={30} /></Link>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="docs-menu" className="-mr-2 px-2 py-2 font-medium">
            {open ? 'Close' : 'All docs'}
          </button>
        </div>
        <div id="docs-menu" hidden={!open} className="max-h-[75svh] overflow-y-auto pb-6 pt-3">{nav}</div>
      </div>
      <aside className="hidden w-52 shrink-0 md:block">
        <div className="sticky top-10">{nav}</div>
      </aside>
    </>
  )
}
