import { Fragment } from 'react'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { Wire } from '@/components/site/Wire'
import { FlockSpot } from '@/components/flock/FlockSpot'

// Grouped the way I actually work; every item here is something I use.
const groups = [
  { title: 'Frontend', items: ['Next.js', 'React', 'TypeScript', 'Tailwind'] },
  { title: 'Cloud and DevOps', items: ['Docker', 'Kubernetes', 'CI/CD', 'AWS', 'Azure'] },
  { title: 'Platform and identity', items: ['Entra ID', 'Python', 'BPMN'] },
  { title: 'Creative', items: ['Three.js', 'WebGL'] },
]

export function Stack() {
  return (
    <Chapter id="stack" sky="petrol" label="Stack" className="pb-32 pt-36">
      <Wing lines={['What I', 'land on.']} to={125} className="text-[clamp(2.9rem,8vw,8.6rem)]" />
      <p className="lead mt-6 max-w-[30em] text-mist">Interfaces, infrastructure and identity: the tools I reach for every day.</p>
      <FlockSpot form="wires" fit="fill" className="mt-8">
        <dl>
          {groups.map((g) => (
            <Fragment key={g.title}>
              <div className="flex flex-col gap-x-[5vw] gap-y-2 pb-11 pt-10 md:pb-[1.4rem] md:flex-row md:items-end md:justify-between md:pt-20">
                <dt data-no-perch className="w-fit shrink-0 text-mist">{g.title}</dt>
                <dd data-no-perch className="m-0 flex w-fit flex-wrap gap-x-[0.6em] font-display text-[clamp(1.7rem,3.6vw,3.6rem)] font-bold leading-[1.05] tracking-[-0.015em] md:justify-end">
                  {g.items.map((t, i) => (
                    <span key={t}>{t}{i < g.items.length - 1 && <span className="sr-only">, </span>}</span>
                  ))}
                </dd>
              </div>
              <div aria-hidden><Wire perch /></div>
            </Fragment>
          ))}
        </dl>
      </FlockSpot>
    </Chapter>
  )
}
