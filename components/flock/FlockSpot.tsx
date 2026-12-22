'use client'

import { useEffect, useRef, type ReactNode, type Ref } from 'react'
import { cn } from '@/lib/utils'
import { markBlades, redaction, signs, toSvg, type FormName, type SignName } from './paths'
import { addSpot } from './store'

const INK = ['#efe8d8', '#9f7dff', '#4fc9ae', '#f2cc5c']

/** Line drawing of a sign: what you get without WebGL or with reduced motion. */
function Drawing({ form }: { form: FormName }) {
  if (form === 'mark')
    return markBlades.map((b, i) => <path key={i} d={toSvg(b.pts) + 'Z'} fill={i ? '#7043ec' : INK[0]} />)
  if (form === 'classified')
    return redaction.map((r) => (
      <rect key={r.y} x={r.x0 * 100} y={-(r.y + r.h) * 100} width={(r.x1 - r.x0) * 100} height={r.h * 200} fill={INK[0]} />
    ))
  if (!(form in signs)) return null
  return signs[form as SignName].map((p, i) => (
    <path key={i} d={toSvg(p.pts)} fill="none" stroke={INK[p.tint]} strokeWidth={p.width * 90} strokeLinejoin="round" opacity={0.9} />
  ))
}

/**
 * Calls the flock. Whichever spot is closest to the middle of the screen gets
 * it, sized to this element.
 */
export function FlockSpot({ as: Tag = 'div', form, fit = 'contain', className, children }: {
  /** `span` where a div is not allowed, inside headings */
  as?: 'div' | 'span'
  form: FormName
  fit?: 'contain' | 'fill'
  className?: string
  children?: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (ref.current) return addSpot({ el: ref.current, form, fit })
  }, [form, fit])
  const drawn = fit === 'contain' && form !== 'murmur'
  return (
    <Tag ref={ref as Ref<never>} className={cn('relative', className)}>
      {drawn && (
        <svg viewBox="-110 -110 220 220" aria-hidden className="flock-fallback absolute inset-0 h-full w-full">
          <Drawing form={form} />
        </svg>
      )}
      {children}
    </Tag>
  )
}
