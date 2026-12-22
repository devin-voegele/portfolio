'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { FlockSpot } from '@/components/flock/FlockSpot'
import { projects } from '@/lib/projects'

const list = projects.slice(1)

/**
 * The flock keeps its place and changes its mind: whichever project is at
 * reading height decides what it draws.
 */
export function Work() {
  const [active, setActive] = useState(0)
  const rows = useRef<(HTMLLIElement | null)[]>([])

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(rows.current.indexOf(e.target as HTMLLIElement))),
      { rootMargin: '-50% 0px -50% 0px' },
    )
    rows.current.forEach((r) => r && io.observe(r))
    return () => io.disconnect()
  }, [])

  return (
    <Chapter id="work" label="Work" className="pt-20">
      <h2 className="sr-only">Work</h2>
      <div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:gap-x-[5vw]">
        <ol>
          {list.map((p, i) => (
            <li key={p.slug} ref={(el) => void (rows.current[i] = el)} className="flex flex-col justify-center py-16 lg:min-h-[86svh] lg:py-0">
              <FlockSpot form={p.form} className="mx-auto mb-8 aspect-square w-[min(78vw,26rem)] lg:hidden" />
              {p.href ? (
                <Link href={p.href} className="group block no-underline">
                  <Wing as="h3" lines={[p.title]} to={112.5} className="text-[clamp(1.7rem,9.8vw,2.8rem)] md:text-[clamp(2.8rem,6.1vw,6.6rem)] transition-colors duration-200 group-hover:text-straw" />
                </Link>
              ) : (
                <Wing as="h3" lines={[p.title]} to={112.5} className="text-[clamp(1.7rem,9.8vw,2.8rem)] md:text-[clamp(2.8rem,6.1vw,6.6rem)]" />
              )}
              <p className="lead mt-5 max-w-[24em]">{p.desc}</p>
              <p className="mt-4 text-mist">{p.year}, {p.stack.join(', ')}</p>
              {p.href && (
                <p className="mt-6 flex gap-7 font-medium">
                  <Link href={p.href} className="tlink">Case study<span className="sr-only">: {p.title}</span></Link>
                  {p.live && (
                    <a href={p.live} target="_blank" rel="noopener noreferrer" className="tlink">{p.live.replace(/https:\/\/(www\.)?/, '')}</a>
                  )}
                </p>
              )}
            </li>
          ))}
        </ol>
        <div className="hidden lg:block">
          <div className="sticky top-0 flex h-svh flex-col items-center justify-center">
            <FlockSpot form={list[active].form} className="aspect-square w-[min(100%,72svh)]" />
            <p aria-hidden className="mt-3 text-mist">{list[active].sign}</p>
          </div>
        </div>
      </div>
    </Chapter>
  )
}
