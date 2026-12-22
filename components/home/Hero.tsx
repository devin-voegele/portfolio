import Link from 'next/link'
import { Chapter } from '@/components/site/Chapter'
import { Blade } from '@/components/site/Blade'
import { Wire } from '@/components/site/Wire'
import { FlockSpot } from '@/components/flock/FlockSpot'
import { posts } from '@/lib/posts'
import { Unfold } from './Unfold'

const SURNAME = [...'Vögele']

/**
 * The first name is folded and opens where you point, the surname has its wings open. The surname is real
 * text; once the flock is up it fades back and the birds take the letters' place.
 */
export function Hero() {
  const latest = posts[0]
  return (
    <Chapter id="hero" label="Introduction" className="flex min-h-svh flex-col justify-end pb-5 pt-20">
      <div className="relative my-auto">
        <h1 aria-label="Devin Vögele" className="name uppercase">
          <Unfold className="block w-fit cursor-default">Devin</Unfold>{' '}
          <FlockSpot as="span" form="name" fit="fill" className="name block w-fit">
            {SURNAME.map((c, i) => (
              <span key={i} data-letter={c.toUpperCase()} style={{ '--i': i } as React.CSSProperties}>
                {c}
              </span>
            ))}
          </FlockSpot>
        </h1>

        <div className="hero-lead mt-6">
          <p className="lead max-w-[27em]">
            Platform developer at PwC Switzerland and co-founder of UNCAPPD. I build fast, considered interfaces, and the
            cloud, identity and automation underneath them.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Blade href="#contact">Work with me</Blade>
            <a href="#work" className="tlink font-medium">See the work</a>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <Wire />
        <ul className="flex flex-col justify-between gap-x-10 gap-y-1 pt-4 text-[0.95rem] text-mist sm:flex-row">
          <li>
            Now building <Link href="/work/uncappd" className="tlink text-bone">UNCAPPD</Link>
          </li>
          <li className="hidden md:block">
            Latest note: <Link href={`/blog/${latest.slug}`} className="tlink text-bone">{latest.title}</Link>
          </li>
          <li>Based in Switzerland, open to new projects</li>
        </ul>
      </div>
    </Chapter>
  )
}
