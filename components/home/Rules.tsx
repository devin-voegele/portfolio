'use client'

import { useEffect, useState } from 'react'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { FlockSpot } from '@/components/flock/FlockSpot'
import { flock } from '@/components/flock/store'

const rules = [
  { key: 'separation', name: 'Separation', start: 50, text: 'Keep your distance. Small parts with clear edges, so one can change without the rest falling over.' },
  { key: 'alignment', name: 'Alignment', start: 65, text: 'Fly the same way. Types, tests and CI keep every part pointed in one direction.' },
  { key: 'cohesion', name: 'Cohesion', start: 50, text: 'Stay together. One product, from the first pixel down to the identity layer.' },
] as const

/** Craig Reynolds' three flocking rules, and what they have to do with software. */
export function Rules() {
  const [v, setV] = useState({ separation: 50, alignment: 65, cohesion: 50 })
  useEffect(() => {
    flock.rules = { separation: v.separation / 100, alignment: v.alignment / 100, cohesion: v.cohesion / 100 }
  }, [v])

  return (
    <Chapter sky="plum" label="How I build" className="flex flex-col pb-20 pt-24">
      <Wing lines={['Three rules', 'hold a flock together.']} to={100} wrap className="text-[clamp(2.1rem,6.2vw,6.4rem)]" />
      <p className="lead mt-6 max-w-[33em] text-mist">
        No bird is in charge. Each one keeps to three simple rules, and the group does the rest. Good software works the
        same way.<span className="needs-flock"> Pull the birds below and see.</span>
      </p>
      <FlockSpot form="murmur" fit="fill" className="needs-flock h-[52svh]" />
      <div className="grid gap-x-[5vw] gap-y-8 pt-8 md:grid-cols-3">
        {rules.map((r) => (
          <div key={r.key}>
            <input
              type="range"
              className="dial needs-flock"
              min={0}
              max={100}
              value={v[r.key]}
              id={`rule-${r.key}`}
              aria-describedby={`rule-${r.key}-text`}
              onChange={(e) => setV({ ...v, [r.key]: Number(e.target.value) })}
            />
            <label htmlFor={`rule-${r.key}`} className="mt-1 block text-xl font-semibold">{r.name}</label>
            <p id={`rule-${r.key}-text`} className="mt-1 max-w-[24em] text-mist">{r.text}</p>
          </div>
        ))}
      </div>
    </Chapter>
  )
}
