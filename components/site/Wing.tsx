'use client'

import { useRef } from 'react'
import { cn } from '@/lib/utils'
import { gsap, useGSAP } from '@/lib/gsap'

/**
 * Headline with a wingspan: folded when it comes in at the bottom, spread by the
 * time you read it. Bound to scroll, so it closes again if you go back. Lines are
 * given explicitly because the width changes and they must not re-wrap.
 */
export function Wing({ as: Tag = 'h2', lines, from = 60, to = 125, wrap = false, className }: {
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  lines: string[]
  from?: number
  to?: number
  /** Long lines: on phones they wrap and stay still instead of running off the page. */
  wrap?: boolean
  className?: string
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      const small = window.matchMedia('(max-width: 767px)').matches
      mm.add(`(prefers-reduced-motion: no-preference)${wrap ? ' and (min-width: 768px)' : ''}`, () => {
        gsap.utils.toArray<HTMLElement>('[data-line]', ref.current).forEach((line, i) => {
          gsap.fromTo(
            line,
            { fontStretch: `${from}%` },
            {
              fontStretch: `${to}%`,
              ease: 'none',
              // every new width makes the browser cut the font again; phones get steps too small to see
              modifiers: small ? { fontStretch: (v: string) => `${Math.round(parseFloat(v) / 1.25) * 1.25}%` } : undefined,
              scrollTrigger: { trigger: line, start: `top ${100 - i * 4}%`, end: `top ${58 - i * 4}%`, scrub: 0.5 },
            },
          )
        })
      })
    },
    { scope: ref, dependencies: [from, to, wrap] },
  )
  return (
    <Tag ref={ref} className={cn('wing block', className)}>
      {lines.map((l, i) => (
        <span key={i} data-line className={cn('block', wrap ? 'md:whitespace-nowrap' : 'whitespace-nowrap')} style={{ fontStretch: `${to}%` }}>
          {l}{' '}
        </span>
      ))}
    </Tag>
  )
}
