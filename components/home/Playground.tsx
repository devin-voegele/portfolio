'use client'

import { useEffect, useRef, useState } from 'react'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { Blade } from '@/components/site/Blade'
import { SignalPit } from '@/components/lab/SignalPit'
import { usePerfMode } from '@/components/providers/PerfProvider'

/**
 * The Signal Pit, only loaded once you are close and only on machines that can
 * take it. Everyone else gets the link to /lab.
 */
export function Playground() {
  const host = useRef<HTMLDivElement>(null)
  const tier = usePerfMode()
  const [near, setNear] = useState(false)

  useEffect(() => {
    if (tier !== 'full' || !host.current) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: '600px 0px' })
    io.observe(host.current)
    return () => io.disconnect()
  }, [tier])

  return (
    <Chapter id="playground" label="Lab" className="pb-16 pt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-[5vw] gap-y-6">
        <Wing lines={['Things to throw.']} to={112.5} className="text-[clamp(1.6rem,8.6vw,2.6rem)] md:text-[clamp(2.6rem,5.4vw,6rem)]" />
        <div className="max-w-[25rem]">
          <p className="text-mist">
            The Signal Pit: rigid-body physics with Three.js and Rapier. Your cursor pushes, a click is a shockwave.
          </p>
          <p className="mt-4"><Blade href="/lab" tone="ghost">Open the lab</Blade></p>
        </div>
      </div>
      <div ref={host} className="-mx-gutter mt-6 hidden min-h-[max(420px,70svh)] md:block [html[data-perf=off]_&]:hidden [html[data-perf=reduced]_&]:hidden">
        {near && tier === 'full' && <SignalPit height="70svh" />}
      </div>
    </Chapter>
  )
}
