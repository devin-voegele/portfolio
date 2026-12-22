import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { FlockSpot } from '@/components/flock/FlockSpot'

export function About() {
  return (
    <Chapter id="about" sky="plum" label="About" className="grid min-h-svh items-center gap-x-[6vw] gap-y-10 py-28 lg:grid-cols-[1.15fr_1fr]">
      <div>
        <Wing lines={['Considered,', 'and fast.']} to={112.5} className="text-[clamp(2rem,11.6vw,3.2rem)] md:text-[clamp(3.2rem,7vw,7.2rem)]" />
        <div className="mt-10 grid max-w-[44rem] gap-6 text-mist">
          <p className="lead text-bone">
            I&apos;m a developer and creative technologist based in Switzerland, currently in platform development at PwC
            Switzerland. I also co-founded UNCAPPD, where I build the whole digital experience.
          </p>
          <p>
            My work runs from the interface down into the platform: motion and layout on the front, then cloud, automation
            and identity underneath. I want sharp systems, clear interfaces and infrastructure that just works.
          </p>
          <p>Off the clock: motorsport media, video editing, sim racing and enduro MTB.</p>
        </div>
      </div>
      <FlockSpot form="mark" className="mx-auto aspect-square w-[min(74vw,34rem)] lg:w-full lg:max-w-[38rem]" />
    </Chapter>
  )
}
