'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { gsap } from '@/lib/gsap'
import { Logo } from './Logo'

// The finder loads the first time somebody reaches for it.
const loadFinder = () => import('./Finder')
const Finder = dynamic(loadFinder, { ssr: false })

interface Item {
  name: string
  href: string
  section?: string
}

const items: Item[] = [
  { name: 'About', href: '/#about', section: 'about' },
  { name: 'Work', href: '/#work', section: 'work' },
  { name: 'Lab', href: '/lab' },
  { name: 'SEO', href: '/seo' },
  { name: 'Writing', href: '/blog' },
  { name: 'Docs', href: '/docs' },
  { name: 'Contact', href: '/#contact', section: 'contact' },
]

/**
 * One small bird marks where you are. Point at another link and it hops over in
 * an arc; leave and it flies home.
 */
export function Nav() {
  const pathname = usePathname()
  const home = pathname === '/'
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState('')
  const [away, setAway] = useState(false)
  const [finding, setFinding] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const bar = useRef<HTMLElement>(null)
  const bird = useRef<HTMLSpanElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const at = useRef<number | null>(null)

  // out of the way while you read down, back as soon as you scroll up
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 40)
      if (Math.abs(y - last) < 6) return
      setAway(y > last && y > 300)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setSection('')
    if (!home) return
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => setSection((s) => (e.isIntersecting ? e.target.id : s === e.target.id ? '' : s))),
      { rootMargin: '-50% 0px -50% 0px' },
    )
    items.forEach((i) => {
      const el = i.section && document.getElementById(i.section)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [home, pathname])

  const isActive = (i: Item) =>
    i.section
      ? home && section === i.section
      : pathname === i.href || pathname.startsWith(i.href + '/') || (i.href === '/seo' && pathname === '/de/seo')
  const active = items.findIndex(isActive)

  const hop = (index: number) => {
    const b = bird.current
    const link = bar.current?.querySelectorAll<HTMLElement>('[data-nav]')[index]
    if (!b) return
    if (!link) {
      at.current = null
      gsap.to(b, { autoAlpha: 0, y: -26, duration: 0.35, ease: 'power2.in', overwrite: true })
      return
    }
    const li = link.parentElement as HTMLElement
    const x = li.offsetLeft + li.offsetWidth / 2
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    gsap.killTweensOf(b)
    if (at.current === null || still) gsap.set(b, { x, y: still ? 0 : -26 })
    const from = Number(gsap.getProperty(b, 'x'))
    at.current = index
    gsap.set(b, { autoAlpha: 1 })
    if (still) return
    const lift = Math.min(26, 8 + Math.abs(x - from) * 0.12)
    gsap.to(b, { x, duration: 0.5, ease: 'power2.inOut' })
    gsap.to(b, {
      keyframes: [
        { y: -lift, duration: 0.24, ease: 'power2.out' },
        { y: 0, duration: 0.26, ease: 'power2.in' },
        { y: -2.5, duration: 0.09 },
        { y: 0, duration: 0.12 },
      ],
    })
  }
  useLayoutEffect(() => hop(active), [active]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setOpen(false), [pathname])

  // Ctrl/Cmd K from anywhere, or / when you are not already writing something
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const writing = (e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')
      const k = e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey
      if (!k && (e.key !== '/' || writing || e.ctrlKey || e.metaKey || e.altKey)) return
      e.preventDefault()
      setOpen(false)
      setFinding(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const find = (
    <button
      type="button"
      onClick={() => setFinding(true)}
      onPointerEnter={loadFinder}
      onFocus={loadFinder}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K /"
      title="Search (Ctrl K)"
      className="cursor-pointer px-2 py-2 text-base font-medium text-bone min-[900px]:text-[0.95rem]"
    >
      Search
    </button>
  )
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.current?.querySelector<HTMLElement>('a')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    const mq = window.matchMedia('(min-width: 900px)')
    const onMq = () => mq.matches && setOpen(false)
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
    }
  }, [open])

  return (
    <header
      ref={bar}
      data-site-header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[transform,background-color] duration-500 ease-wing focus-within:translate-y-0',
        scrolled && 'bg-[var(--sky)]',
        away && !open && '-translate-y-full',
      )}
    >
      {/* first stop for the keyboard; a jump by hand, because smooth scrolling would swallow the focus */}
      <a
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
        className="absolute left-gutter top-3 z-20 -translate-y-24 bg-straw px-4 py-3 font-semibold text-night focus:translate-y-0"
      >
        Skip to content
      </a>
      <div className="relative z-10 flex items-center justify-between px-gutter py-4">
        <Link href="/" aria-label="Devin Vögele, home" className={cn('-m-2 p-2 text-bone', open && '[--logo-accent:#0b0912]')}>
          <Logo size={34} />
        </Link>

        <div className="flex items-center gap-2 min-[900px]:gap-5">
        <nav aria-label="Primary" className="relative hidden min-[900px]:block" onMouseLeave={() => hop(active)}>
          <span ref={bird} aria-hidden className="invisible absolute -top-1 left-0 -ml-2 block">
            <svg width="16" height="10" viewBox="0 0 16 10" className="block">
              <path d="M0 1.5 5 0l3 5.2L11 0l5 1.5L8 10z" fill="var(--straw)" />
            </svg>
          </span>
          <ul className="flex items-center gap-7">
            {items.map((l, i) => (
              <li key={l.name}>
                <Link
                  data-nav
                  href={l.href}
                  onMouseEnter={() => hop(i)}
                  onFocus={() => hop(i)}
                  onBlur={() => hop(active)}
                  aria-current={isActive(l) ? (l.section ? 'true' : 'page') : undefined}
                  className="block py-2 text-[0.95rem] font-medium text-bone no-underline"
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {!open && find}

        <button
          ref={toggle}
          type="button"
          className="-mr-2 px-2 py-2 text-base font-medium text-bone min-[900px]:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          {open ? 'Close' : 'Menu'}
        </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        data-lenis-prevent
        inert={!open}
        className={cn(
          'fixed inset-0 flex h-dvh flex-col justify-between overflow-y-auto bg-violet px-gutter pb-8 pt-24 transition-[clip-path] duration-500 ease-wing min-[900px]:hidden',
          open ? '[clip-path:polygon(0_0,100%_0,100%_100%,0_100%)]' : '[clip-path:polygon(0_0,100%_0,100%_0,0_-20%)]',
        )}
      >
        <ul>
          {items.map((l) => (
            <li key={l.name}>
              <Link
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(l) ? 'page' : undefined}
                className="block py-1 font-display text-[clamp(2.4rem,7.4svh,4rem)] font-extrabold leading-none tracking-[-0.02em] text-white no-underline [font-stretch:100%]"
              >
                {l.name}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-8 text-white">
          <a className="tlink" href="https://github.com/devin-voegele/" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a className="tlink" href="https://www.linkedin.com/in/devin-voegele-2a5989293" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a className="tlink" href="https://www.instagram.com/devinvoe/" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a className="tlink" href="mailto:devin.voegele@microsun.ch">Email</a>
        </div>
      </div>
      {finding && <Finder onClose={() => setFinding(false)} />}
    </header>
  )
}
