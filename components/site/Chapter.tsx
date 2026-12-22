'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { SkyName } from '@/components/flock/sky'

// Chapters currently crossing the middle of the screen, newest last.
const crossing: { sky: SkyName }[] = []
const apply = () => {
  document.documentElement.dataset.sky = crossing[crossing.length - 1]?.sky ?? 'night'
}

/** A section that sets the colour of the sky while it is the one you are reading. */
export function Chapter({ sky = 'night', id, label, className, children }: {
  sky?: SkyName
  id?: string
  label?: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const me = { sky }
    const leave = () => {
      const i = crossing.indexOf(me)
      if (i > -1) crossing.splice(i, 1)
      apply()
    }
    const io = new IntersectionObserver(
      ([e]) => {
        leave()
        if (e.isIntersecting) crossing.push(me)
        apply()
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      leave()
    }
  }, [sky])
  return (
    <section ref={ref} id={id} aria-label={label} className={cn('relative px-gutter', className)}>
      {children}
    </section>
  )
}
