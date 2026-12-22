'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { gsap } from '@/lib/gsap'
import { startle } from '@/components/flock/store'

/**
 * A rule that behaves like a cable: cross it with the pointer and it bends, let
 * go and it rings out. Any birds sitting there take off.
 */
export function Wire({ className, perch = false }: { className?: string; perch?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    const s = { x: 50, y: 0 }
    const draw = () => path.current?.setAttribute('d', `M0 30 Q${s.x} ${30 + s.y * 2} 100 30`)
    let held = false
    let lastY = 0
    const release = (e: PointerEvent, r: DOMRect) => {
      held = false
      if (Math.abs(s.y) > 6) startle(e.clientX, r.top + r.height / 2, 190, 0.9)
      gsap.to(s, { y: 0, duration: 1.3, ease: 'elastic.out(1.1, 0.22)', onUpdate: draw, overwrite: true })
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      if (r.bottom < -40 || r.top > window.innerHeight + 40) return
      const mid = r.top + r.height / 2
      const dy = e.clientY - mid
      const over = e.clientX > r.left && e.clientX < r.right
      // you have to cross the wire to catch it, brushing past is not enough
      if (!held && over && lastY && Math.sign(e.clientY - mid) !== Math.sign(lastY - mid) && Math.abs(dy) < 60) held = true
      lastY = e.clientY
      if (!held) return
      if (!over || Math.abs(dy) > 26) return release(e, r)
      s.x = ((e.clientX - r.left) / r.width) * 100
      s.y = dy
      gsap.killTweensOf(s)
      draw()
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      gsap.killTweensOf(s)
    }
  }, [])

  return (
    <div ref={host} aria-hidden data-wire={perch ? '' : undefined} className={cn('pointer-events-none relative h-px w-full', className)}>
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" className="absolute inset-x-0 top-1/2 h-[60px] w-full -translate-y-1/2 overflow-visible">
        <path ref={path} d="M0 30 Q50 30 100 30" fill="none" stroke="var(--line)" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}
