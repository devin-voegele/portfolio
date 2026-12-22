'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import type { SeoCopy } from './copy'

/**
 * A search result that corrects itself once you see it: the panel's job title
 * flips from the wrong one to the right one, which is what happened to mine.
 */
export function SerpMock({ c }: { c: SeoCopy['serp'] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fixed, setFixed] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    let t = 0
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        t = window.setTimeout(() => setFixed(true), 1100)
      },
      { threshold: 0.6 },
    )
    io.observe(ref.current)
    return () => {
      io.disconnect()
      clearTimeout(t)
    }
  }, [])

  const line = 'absolute inset-0 transition-[transform,opacity] duration-500 ease-wing'
  return (
    <div ref={ref} aria-hidden className="bg-bone p-5 text-night sm:p-8">
      <p className="border-b-2 border-night pb-3 text-lg">{c.query}</p>
      <p className="wing mt-7 text-[clamp(2.2rem,4vw,3.6rem)] [font-stretch:112.5%]">{c.name}</p>
      <p className="relative mt-3 h-8 overflow-hidden text-xl font-medium">
        <span className={cn(line, 'text-[#6b6478] line-through', fixed && '-translate-y-full opacity-0')}>{c.wrong}</span>
        <span className={cn(line, 'text-[#5a2fd0]', !fixed && 'translate-y-full opacity-0')}>{c.right}</span>
      </p>
      <p className="mt-9 text-[0.95rem] text-[#5d566b]">{c.url}</p>
      <p className="text-xl font-medium text-[#5a2fd0]">{c.title}</p>
      <div className="mt-3 h-2.5 w-11/12 bg-[#d5ccb9]" />
      <div className="mt-2 h-2.5 w-8/12 bg-[#d5ccb9]" />
    </div>
  )
}
