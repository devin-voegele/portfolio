'use client'

import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'

const REST = 62.5 // % width of the folded name
const WIDEST = 118 // beyond this an I is mostly gaps
const CUTS = [50, 62.5, 75, 87.5, 100, 125, 150]

/**
 * A word that opens where you touch it. The letter under the pointer spreads
 * along the font's width axis and its neighbours fold up to make the room, so the
 * word always keeps exactly the same length. On a spring, so it swings back.
 */
export function Unfold({ children: word, className }: { children: string; className?: string }) {
  const host = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    // fixed slots, with the letter inside free to grow and slide: only transforms
    // move it, so the browser never sees the layout shift
    const slots = [...el.children] as HTMLElement[]
    const letters = slots.map((s) => s.firstElementChild as HTMLElement)

    // width of every letter at every cut, in em, measured once
    let table: number[][] = []
    let rest: number[] = []
    let total = 0
    let centres: number[] = []
    const measure = () => {
      const em = parseFloat(getComputedStyle(el).fontSize)
      const cols = CUTS.map((c) => {
        letters.forEach((l) => (l.style.fontStretch = `${c}%`))
        return letters.map((l) => l.getBoundingClientRect().width / em)
      })
      letters.forEach((l) => (l.style.fontStretch = ''))
      table = letters.map((_, i) => cols.map((c) => c[i]))
      rest = cols[CUTS.indexOf(REST)]
      slots.forEach((s, i) => (s.style.width = `${rest[i]}em`))
      total = rest.reduce((a, b) => a + b, 0)
      let x = 0
      centres = rest.map((w) => (x += w) - w / 2).map((c) => c / total)
    }
    const widthAt = (i: number, s: number) => {
      let k = 1
      while (k < CUTS.length - 1 && CUTS[k] < s) k++
      return table[i][k - 1] + ((table[i][k] - table[i][k - 1]) * (s - CUTS[k - 1])) / (CUTS[k] - CUTS[k - 1])
    }

    // at: where along the word (0..1), open: how far
    const at = { x: 0.5, v: 0, to: 0.5 }
    const open = { x: 0, v: 0, to: 0 }
    const spring = (s: typeof at, stiff: number, damp: number, dt: number) => {
      s.v += ((s.to - s.x) * stiff - s.v * damp) * dt
      s.x += s.v * dt
    }
    let running = false
    const tick = (_: number, ms: number) => {
      const steps = Math.min(6, Math.ceil(ms / 8))
      for (let i = 0; i < steps; i++) {
        spring(at, 260, 26, Math.min(ms, 48) / steps / 1000)
        spring(open, 190, 13, Math.min(ms, 48) / steps / 1000)
      }
      if (!open.to && Math.abs(open.x) < 0.002 && Math.abs(open.v) < 0.02) {
        gsap.ticker.remove(tick)
        running = false
        letters.forEach((l) => (l.style.fontStretch = l.style.transform = ''))
        return
      }
      const want = centres.map((c) => REST + open.x * 150 * Math.exp(-(((at.x - c) / 0.17) ** 2)))
      // take the same amount off everyone until the word fits its old length again
      const cut = (off: number) => want.map((w) => Math.min(WIDEST, Math.max(50, w - off)))
      let lo = -110
      let hi = 160
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2
        if (cut(mid).reduce((s, c, k) => s + widthAt(k, c), 0) > total) lo = mid
        else hi = mid
      }
      let slide = 0
      cut(hi).forEach((c, i) => {
        letters[i].style.fontStretch = `${c.toFixed(2)}%`
        letters[i].style.transform = `translateX(${slide.toFixed(4)}em)`
        slide += widthAt(i, c) - rest[i]
      })
    }
    const wake = () => {
      if (!table.length) measure()
      if (!running) gsap.ticker.add(tick)
      running = true
    }

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      at.to = (e.clientX - r.left) / r.width
      if (!open.to && Math.abs(open.x) < 0.05) at.x = at.to
      gsap.killTweensOf(at)
      open.to = 1
      wake()
    }
    const leave = () => (open.to = 0)

    // once, as the birds come in from the right, it stretches to show that it can
    const hello = window.setTimeout(() => {
      if (open.to || window.scrollY > window.innerHeight * 0.4) return
      at.x = at.to = 1.15
      open.to = 1
      wake()
      gsap.to(at, { to: -0.15, duration: 1.15, ease: 'sine.inOut', onComplete: () => void (open.to = 0) })
    }, 1500)

    el.addEventListener('pointerdown', move)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointercancel', leave)
    return () => {
      clearTimeout(hello)
      gsap.killTweensOf(at)
      gsap.ticker.remove(tick)
      el.removeEventListener('pointerdown', move)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointercancel', leave)
    }
  }, [])

  return (
    <span ref={host} className={className} style={{ fontStretch: `${REST}%`, touchAction: 'pan-y' }}>
      {[...word].map((c, i) => <span key={i} className="inline-block"><span className="inline-block">{c}</span></span>)}
    </span>
  )
}
