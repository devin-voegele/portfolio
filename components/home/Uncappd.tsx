import Image from 'next/image'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { Wire } from '@/components/site/Wire'
import { Blade } from '@/components/site/Blade'
import { FlockSpot } from '@/components/flock/FlockSpot'

const builds = [
  {
    title: 'The story site',
    state: 'Live',
    body: 'One scrolling story in raw WebGL: polished chrome lettering, a liquid cursor reveal and particles that become each chapter. About 69 KB of gzipped JavaScript.',
  },
  {
    title: 'The app',
    state: 'Pre-launch',
    body: 'Matching, messages and partnerships for athletes, brands and the team, in English and German. Crew sign-in is live. The pilot, matched by hand, comes next.',
  },
]

export function Uncappd() {
  return (
    <Chapter id="uncappd" label="UNCAPPD" className="pb-24 pt-32">
      <div className="grid items-center gap-x-[5vw] gap-y-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="order-2 lg:order-1">
          <p className="lead max-w-[26em]">
            I co-founded UNCAPPD (formerly SWAPPD) in Switzerland in late summer 2026. It brings athletes and brands
            together on fit, not follower counts, and I design and build all of it that lives on a screen.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Blade href="/work/uncappd">Read the case study</Blade>
            <a href="https://uncappd.ch" target="_blank" rel="noopener noreferrer" className="tlink font-medium">uncappd.ch</a>
          </div>
        </div>
        <FlockSpot form="uncappd" className="order-1 aspect-[5/3] w-full lg:order-2 lg:aspect-[4/3]" />
      </div>

      <Wing lines={['UNCAPPD']} from={62.5} to={150} className="wing-full mt-10" />

      <div className="mt-8 grid items-end gap-x-[5vw] gap-y-12 lg:grid-cols-[1.45fr_1fr]">
        <div className="frame">
          <Image
            src="/work/uncappd.webp"
            alt="The UNCAPPD homepage: a skier in mid-air over chrome lettering and the line “The place where everything begins.”"
            width={1200}
            height={630}
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="h-auto w-full"
          />
        </div>
        <div>
          {builds.map((b) => (
            <div key={b.title} className="pb-9 last:pb-0">
              <Wire />
              <h3 className="flex items-baseline justify-between gap-4 pt-4 text-xl font-semibold">
                {b.title}
                <span className="text-base font-normal text-petrol">{b.state}</span>
              </h3>
              <p className="mt-2 text-mist">{b.body}</p>
            </div>
          ))}
        </div>
      </div>
    </Chapter>
  )
}
