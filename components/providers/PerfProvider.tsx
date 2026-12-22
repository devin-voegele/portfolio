'use client'
import { createContext, useContext, useEffect, useState } from 'react'

export type PerfTier = 'full' | 'reduced' | 'off'
const PerfContext = createContext<PerfTier>('full')
export const usePerfMode = () => useContext(PerfContext)

export function PerfProvider({ children }: { children: React.ReactNode }) {
  const [tier, setTier] = useState<PerfTier>('full')

  // Mirror the tier onto <html data-perf> so CSS can gate expensive effects.
  useEffect(() => {
    document.documentElement.dataset.perf = tier
  }, [tier])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTier('off')
      return
    }
    if (!window.matchMedia('(min-width:768px)').matches) {
      setTier('reduced')
      return
    }

    const lowCores =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4

    if (lowCores) {
      setTier('reduced')
      return
    }

    // Median of 60 frames, once loading has calmed down: a mean would count the
    // hiccups of hydration against perfectly fast machines.
    const gaps: number[] = []
    let last = 0
    let raf = 0
    const sample = (now: number) => {
      if (last) gaps.push(now - last)
      last = now
      if (gaps.length < 60) {
        raf = requestAnimationFrame(sample)
        return
      }
      const median = gaps.sort((a, b) => a - b)[30]
      // battery savers cap the page at 30 fps; that is a setting, not a slow machine
      const capped = median > 31 && median < 36
      if (median > 20 && !capped) setTier('reduced')
    }
    const timer = window.setTimeout(() => (raf = requestAnimationFrame(sample)), 1500)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [])

  return <PerfContext.Provider value={tier}>{children}</PerfContext.Provider>
}
