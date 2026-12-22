'use client'

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { find, type Entry } from '@/lib/find'
import { EMAIL } from '@/lib/projects'
import { cn } from '@/lib/utils'
import { addSpot, hasSpots, type Spot } from '@/components/flock/store'

const TRY = ['UNCAPPD', 'Next.js', 'Kubernetes', 'SEO', 'Contact']
const MAX = 20

/**
 * Search that the birds write. The page steps aside, and every letter you type
 * is filled by birds. Pages without a flock (blog, docs, lab) get plain letters.
 */
export default function Finder({ onClose }: { onClose: () => void }) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const word = useRef<HTMLDivElement>(null)
  const letters = useRef<HTMLSpanElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const spot = useRef<Spot | null>(null)

  const hits = useMemo(() => find(query), [query])
  const typed = query.trim()
  const chars = useMemo(() => [...query].map((c) => c.toUpperCase()), [query])

  useLayoutEffect(() => {
    const d = dialog.current
    if (!d) return
    const root = document.documentElement
    root.dataset.finding = ''
    d.showModal()
    input.current?.focus()
    let leave: (() => void) | undefined
    if (hasSpots() && word.current) {
      spot.current = { el: word.current, form: 'word', fit: 'fill', first: true, rev: 0 }
      leave = addSpot(spot.current)
    }
    return () => {
      leave?.()
      spot.current = null
      delete root.dataset.finding
      d.close() // hands the focus back
    }
  }, [])

  // as large as fits on the line, then tell the flock to look again
  useLayoutEffect(() => {
    const fit = () => {
      const [w, l] = [word.current, letters.current]
      if (!w || !l) return
      const full = w.clientHeight / 1.04
      w.style.fontSize = '100px'
      const need = (l.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0
      // a little room at the end for the caret
      w.style.fontSize = `${Math.min(full, need ? ((w.clientWidth * 0.985) / need) * 100 : full)}px`
      if (spot.current) spot.current.rev = (spot.current.rev ?? 0) + 1
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [query])

  useEffect(() => {
    list.current?.children[at]?.scrollIntoView({ block: 'nearest' })
  }, [at])

  const write = (q: string) => {
    setQuery(q.slice(0, MAX))
    setAt(0)
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (hits.length) setAt((at + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length)
    } else if (e.key === 'Escape') {
      e.preventDefault() // a search field would only clear itself
      onClose()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      list.current?.querySelectorAll<HTMLElement>('[role=option]')[at]?.click()
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search"
      data-lenis-prevent
      className="finder"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClose={(e) => !e.currentTarget.open && onClose()}
    >
      <div className="flex min-h-full flex-col px-gutter pb-10">
        <div className="flex items-center justify-between py-4">
          <label htmlFor={`${id}q`} className="py-2 text-mist">Search the site</label>
          <button type="button" onClick={onClose} className="-mr-2 cursor-pointer px-2 py-2 font-medium text-bone">Close</button>
        </div>

        <div ref={word} className="finder-word mt-[3svh] border-b border-[var(--line)]">
          <span ref={letters} aria-hidden>
            <span>
              {chars.map((c, i) => (
                <span key={i} data-letter={c}>{c}</span>
              ))}
            </span>
          </span>
          <input
            ref={input}
            id={`${id}q`}
            type="search"
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls={`${id}l`}
            aria-activedescendant={hits.length ? `${id}${at}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={MAX}
            placeholder="Type"
            value={query}
            onChange={(e) => write(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </div>
        <p role="status" className="sr-only">
          {typed && (hits.length === 1 ? '1 result' : `${hits.length} results`)}
        </p>

        <ul ref={list} id={`${id}l`} role="listbox" aria-label="Results" className="mt-3" hidden={!hits.length}>
          {hits.map((h, i) => (
            <li key={h.kind + h.title} role="presentation" className="border-b border-[var(--line)]">
              <Row entry={h} id={`${id}${i}`} on={i === at} onPoint={() => setAt(i)} onGo={onClose} />
            </li>
          ))}
        </ul>

        {!typed && (
          <div className="mt-6">
            <p className="text-mist">Or let the birds write one of these:</p>
            <div className="-ml-2 mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {TRY.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    write(t)
                    input.current?.focus()
                  }}
                  className="cursor-pointer px-2 py-2 font-display text-[1.35rem] font-bold leading-none text-bone hover:text-straw"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
        {typed && !hits.length && (
          <p className="lead mt-6 max-w-[32em]">
            Nothing here about that yet.{' '}
            <a className="tlink" href={`mailto:${EMAIL}?subject=${encodeURIComponent(`Question about ${typed}`)}`}>Ask me directly</a>
          </p>
        )}
      </div>
    </dialog>
  )
}

function Row({ entry: e, id, on, onPoint, onGo }: { entry: Entry; id: string; on: boolean; onPoint: () => void; onGo: () => void }) {
  const props = {
    id,
    role: 'option',
    'aria-selected': on,
    tabIndex: -1,
    onPointerMove: on ? undefined : onPoint,
    onClick: onGo,
    className: 'relative grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-3 text-bone no-underline md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_5rem]',
  }
  const inner = (
    <>
      <span className={cn('flex min-w-0 items-baseline gap-3 font-display text-[1.3rem] font-bold leading-tight md:text-[1.5rem]', on && 'text-straw')}>
        <svg aria-hidden width="16" height="10" viewBox="0 0 16 10" className={cn('shrink-0 -translate-y-0.5', on ? 'visible' : 'invisible')}>
          <path d="M0 1.5 5 0l3 5.2L11 0l5 1.5L8 10z" fill="var(--straw)" />
        </svg>
        {e.title}
      </span>
      <span className="order-3 col-span-2 truncate pl-7 text-mist md:order-none md:col-span-1 md:pl-0">
        {e.desc}
      </span>
      <span className="text-right text-mist">{e.kind}</span>
    </>
  )
  if (e.href.startsWith('/')) return <Link href={e.href} {...props}>{inner}</Link>
  const out = e.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}
  return <a href={e.href} {...out} {...props}>{inner}</a>
}
