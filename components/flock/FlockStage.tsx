'use client'

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { usePerfMode } from '@/components/providers/PerfProvider'
import { hasWebGL2, quiet as pause } from '@/lib/quiet'
import { flock, hasSpots, isQuiet, subscribeSpots } from './store'

// three + R3F load after the page is interactive, and only where birds are called.
const FlockScene = dynamic(() => import('./FlockScene'), { ssr: false })

/**
 * Lives in the root layout, so the same flock flies on from page to page. Also
 * owns smooth scrolling, which only runs where the flock does.
 */
export function FlockStage() {
  const tier = usePerfMode()
  const pathname = usePathname()
  const wanted = useSyncExternalStore(subscribeSpots, hasSpots, () => false)
  const quiet = useSyncExternalStore(subscribeSpots, isQuiet, () => false)
  const [supported, setSupported] = useState<boolean | null>(null)
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    let gone = false
    // after the first paint: asking starts the graphics process, and the page would wait for it
    void pause(300).then(() => {
      if (!gone) setSupported(hasWebGL2())
    })
    const onVis = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  const on = wanted && supported === true && tier !== 'off'
  useEffect(() => {
    if (on) setMounted(true)
  }, [on])

  useEffect(() => {
    // 'none' means there will not be one, so controls for it can go too
    const never = supported === false || tier === 'off'
    document.documentElement.dataset.flock = never ? 'none' : on && ready ? 'on' : 'off'
  }, [on, ready, supported, tier])

  useEffect(() => {
    if (!on) return
    const move = (e: PointerEvent) => {
      flock.pointer.x = e.clientX
      flock.pointer.y = e.clientY
      flock.pointer.on = 1
    }
    const gone = () => (flock.pointer.on = 0)
    const up = (e: PointerEvent) => e.pointerType !== 'mouse' && gone()
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', gone)
    document.documentElement.addEventListener('pointerleave', gone)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', gone)
      document.documentElement.removeEventListener('pointerleave', gone)
    }
  }, [on])

  // smooth scroll, driven by GSAP's ticker so ScrollTrigger and the page agree
  useEffect(() => {
    if (!wanted || tier === 'off') return
    const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.11 })
    const raf = (t: number) => lenis.raf(t * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
  }, [wanted, tier, pathname])

  const onReady = useCallback(() => setReady(true), [])
  if (!mounted) return null
  return (
    <div aria-hidden className="flock-stage" data-on={on && ready && !quiet ? '' : undefined}>
      <FlockScene tier={tier} running={on && !hidden && !quiet} onReady={onReady} />
    </div>
  )
}
