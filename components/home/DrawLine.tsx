'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { remeasure, startle } from '@/components/flock/store'
import type { Pt } from '@/components/flock/paths'

const MAX_LINES = 4
const STEP = 10 // px between points once a line is let go

const toPath = (p: Pt[]) => {
  if (p.length < 2) return ''
  let d = `M${p[0][0]} ${p[0][1]}`
  for (let i = 1; i < p.length - 1; i++)
    d += `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`
  return d + `L${p[p.length - 1][0]} ${p[p.length - 1][1]}`
}

const lengthOf = (p: Pt[]) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0)

/** Evenly spaced points along a stroke. */
function even(p: Pt[], n: number): Pt[] {
  const gap = lengthOf(p) / (n - 1)
  const out: Pt[] = [p[0]]
  let need = gap
  for (let i = 1; i < p.length; i++) {
    let [x, y] = p[i - 1]
    let d = Math.hypot(p[i][0] - x, p[i][1] - y)
    while (d >= need && d > 0 && out.length < n - 1) {
      x += ((p[i][0] - x) * need) / d
      y += ((p[i][1] - y) * need) / d
      out.push([x, y])
      d -= need
      need = gap
    }
    need -= d
  }
  out.push(p[p.length - 1])
  return out
}

/** Takes the shake out of a hand-drawn line and keeps its ends where they are. */
function calm(p: Pt[]): Pt[] {
  let a = p
  for (let k = 0; k < 14; k++)
    a = a.map((q, i): Pt => (i && i < a.length - 1 ? [(a[i - 1][0] + q[0] * 2 + a[i + 1][0]) / 4, (a[i - 1][1] + q[1] * 2 + a[i + 1][1]) / 4] : q))
  return a
}

/**
 * "Drop me a line", taken literally: draw one across the headline and birds
 * come down and sit on it. Under the pointer the line is exactly your stroke;
 * let go and it pulls itself taut like a cable, then dips as they land.
 */
export function DrawLine() {
  const area = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [count, setCount] = useState(0)

  const drop = (paths: Element[]) => {
    paths.forEach((p) => {
      p.removeAttribute('data-drawn')
      gsap.to(p, { autoAlpha: 0, duration: 0.25, onComplete: () => p.remove() })
    })
    if (area.current) remeasure(area.current)
  }
  const drawn = () => [...(svg.current?.querySelectorAll('[data-drawn]') ?? [])]
  const clear = () => {
    drop(drawn())
    setCount(0)
  }

  // birds on a drawn line sit in front of the headline, not behind its letters
  useEffect(() => {
    document.documentElement.toggleAttribute('data-lines', count > 0)
    return () => document.documentElement.removeAttribute('data-lines')
  }, [count])

  useEffect(() => {
    const el = area.current
    const s = svg.current
    if (!el || !s) return
    let pts: Pt[] = []
    let live: SVGPathElement | null = null
    let id = -1

    const down = (e: PointerEvent) => {
      if (id !== -1 || e.button !== 0) return
      id = e.pointerId
      el.setPointerCapture(id)
      pts = []
      live = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      s.append(live)
      add(e)
    }
    const add = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = Math.min(r.width, Math.max(0, e.clientX - r.left))
      const y = Math.min(r.height, Math.max(0, e.clientY - r.top))
      const last = pts[pts.length - 1]
      if (!last || Math.hypot(x - last[0], y - last[1]) > 2) pts.push([x, y])
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id || !live) return
      const fine = e.getCoalescedEvents?.() ?? []
      ;(fine.length ? fine : [e]).forEach(add)
      live.setAttribute('d', toPath(pts))
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id || !live) return
      const line = live
      id = -1
      live = null
      const long = lengthOf(pts)
      if (e.type === 'pointercancel' || long < 70) {
        line.remove()
        if (e.type !== 'pointercancel' && long < 12) startle(e.clientX, e.clientY, 200, 0.9) // just a tap
        return
      }
      const raw = even(pts, Math.max(8, Math.round(long / STEP)))
      const end = calm(raw)
      const t = { k: 0, sag: 0 }
      const draw = () =>
        line.setAttribute('d', toPath(raw.map((q, i): Pt => [
          q[0] + (end[i][0] - q[0]) * t.k,
          q[1] + (end[i][1] - q[1]) * t.k + Math.sin((i / (raw.length - 1)) * Math.PI) * t.sag,
        ])))
      gsap.timeline({ onUpdate: draw })
        .to(t, { k: 1, duration: 0.9, ease: 'elastic.out(1.2, 0.3)' })
        .to(t, { sag: 7, duration: 0.12, ease: 'power2.out' }, 0.75)
        .to(t, { sag: 0, duration: 1.1, ease: 'elastic.out(1.1, 0.25)' }, 0.87)

      line.dataset.drawn = end.map((q) => q.map(Math.round).join()).join(' ')
      const all = drawn()
      if (all.length > MAX_LINES) drop(all.slice(0, all.length - MAX_LINES))
      remeasure(el)
      setCount(Math.min(MAX_LINES, all.length))
    }

    // the strokes are in px, so a new width starts a new sheet
    let width = window.innerWidth
    const resize = () => {
      if (window.innerWidth === width) return
      width = window.innerWidth
      clear()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    window.addEventListener('resize', resize)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      window.removeEventListener('resize', resize)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="needs-flock">
      {/* sideways strokes draw, up and down still scrolls the page */}
      <div ref={area} aria-hidden className="absolute inset-x-0 -top-20 bottom-0 cursor-crosshair touch-pan-y select-none">
        <svg ref={svg} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible [&_path]:fill-none [&_path]:stroke-night [&_path]:[stroke-linecap:round] [&_path]:[stroke-width:2.25]" />
      </div>
      <div className="absolute right-0 top-full mt-5 text-right">
        {count ? (
          <button type="button" onClick={clear} className="tlink cursor-pointer font-medium text-white">
            {count > 1 ? 'Clear my lines' : 'Clear my line'}
          </button>
        ) : (
          <p>Go on, draw one. The birds will land on it.</p>
        )}
      </div>
    </div>
  )
}
