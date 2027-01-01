import Image from 'next/image'
import Link from 'next/link'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { Wire } from '@/components/site/Wire'
import { Blade } from '@/components/site/Blade'
import { Footer } from '@/components/site/Footer'
import { FlockSpot } from '@/components/flock/FlockSpot'
import { projects } from '@/lib/projects'
import { breadcrumbs, ld, SITE } from '@/lib/seo'
import { cn } from '@/lib/utils'

interface Shot { src: string; alt: string; width: number; height: number }

export interface CaseStudyData {
  slug: string
  title: string
  year: string
  role: string
  summary: string
  stack: string[]
  status: string
  url?: string
  /** what this is about: the @id of something in the site-wide graph, or the schema.org node itself */
  about?: string | Record<string, unknown>
  /** extra outbound links shown under the header */
  links?: { label: string; url: string }[]
  cover?: Shot
  /** shots: pictures under the text, side by side; upright ones are phones */
  sections: { heading: string; paragraphs: string[]; shots?: Shot[] }[]
  highlights: string[]
}

function Shots({ list }: { list: Shot[] }) {
  const phone = list[0].height > list[0].width
  return (
    <div className={cn('mt-12 grid', phone ? 'mx-auto max-w-[62rem] grid-cols-3 gap-[clamp(0.6rem,2.5vw,2.5rem)]' : 'gap-[clamp(1rem,2.5vw,2.5rem)] md:grid-cols-2')}>
      {list.map((p) => (
        <div key={p.src} className="frame" style={{ '--c': phone ? 'clamp(0.6rem, 2vw, 2rem)' : 'clamp(1.2rem, 2.6vw, 2.6rem)' } as React.CSSProperties}>
          <Image src={p.src} alt={p.alt} width={p.width} height={p.height} sizes={phone ? '(min-width: 1000px) 20rem, 32vw' : '(min-width: 768px) 48vw, 100vw'} className="h-auto w-full" />
        </div>
      ))}
    </div>
  )
}

/**
 * Shared case-study shell with CreativeWork JSON-LD wired to the site-wide
 * Person entity. The flock draws the same sign as on the homepage, so it does
 * not have to move when you click through.
 */
export function CaseStudy({ data }: { data: CaseStudyData }) {
  const path = `/work/${data.slug}`
  const work = {
    '@type': 'CreativeWork',
    name: data.title,
    description: data.summary,
    dateCreated: data.year,
    url: SITE + path,
    ...(data.cover && { image: SITE + data.cover.src }),
    ...(data.about && { about: typeof data.about === 'string' ? { '@id': data.about } : data.about }),
    author: { '@id': 'https://www.voegele.dev/#person' },
    keywords: data.stack.join(', '),
  }
  const jsonLd = { '@context': 'https://schema.org', '@graph': [work, breadcrumbs(['Devin Vögele', ''], [data.title, path])] }
  const linked = projects.filter((p) => p.href)
  const at = linked.findIndex((p) => p.slug === data.slug)
  const next = linked[(at + 1) % linked.length]
  const facts: [string, React.ReactNode][] = [
    ['Role', data.role],
    ['Year', data.year],
    ['Status', data.status],
    ['Built with', data.stack.join(', ')],
  ]

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(jsonLd)} />

      <Chapter label={data.title} className="pb-16 pt-28 lg:pt-24">
        <div className="grid items-center gap-x-[5vw] gap-y-6 lg:min-h-[calc(100svh-15rem)] lg:grid-cols-[1.25fr_1fr]">
          <div className="order-2 lg:order-1">
            <Wing as="h1" lines={[data.title]} from={75} to={112.5} className="text-[clamp(1.7rem,9.8vw,3rem)] md:text-[clamp(3rem,7.4vw,8rem)]" />
            <p className="lead mt-6 max-w-[30em]">{data.summary}</p>
            {(data.url || data.links) && (
              <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                {data.url && <Blade href={data.url}>Visit {data.url.replace(/https:\/\/(www\.)?/, '')}</Blade>}
                {data.links?.map((l) => (
                  <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="tlink font-medium">{l.label}</a>
                ))}
              </div>
            )}
          </div>
          <FlockSpot form={projects[at].form} className="order-1 mx-auto aspect-square w-[min(72vw,24rem)] lg:order-2 lg:w-full lg:max-w-[68svh]" />
        </div>

        <div className="mt-14">
          <Wire />
          <dl className="grid gap-x-10 gap-y-6 pt-5 sm:grid-cols-2 lg:grid-cols-[1fr_0.5fr_1.2fr_1.6fr]">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[0.95rem] text-mist">{k}</dt>
                <dd className="m-0 mt-1 font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Chapter>

      {data.cover && (
        <div className="px-gutter pb-10">
          <div className="frame">
            <Image src={data.cover.src} alt={data.cover.alt} width={data.cover.width} height={data.cover.height} priority sizes="100vw" className="h-auto w-full" />
          </div>
        </div>
      )}

      <div className="px-gutter pb-32 pt-10">
        {[...data.sections, null].map((s, i) => (
          <section key={s?.heading ?? 'highlights'} className="pt-16">
            <Wire />
            <div className="grid gap-x-[5vw] gap-y-6 pt-6 lg:grid-cols-[1fr_1.7fr]">
              <h2 className="m-0 text-[clamp(1.7rem,2.5vw,2.4rem)] font-semibold leading-[1.1] tracking-[-0.03em] lg:sticky lg:top-24 lg:self-start">
                {s?.heading ?? 'In short'}
              </h2>
              {s ? (
                <div className="grid max-w-[42rem] gap-6">
                  {s.paragraphs.map((p, j) => (
                    <p key={j} className={i === 0 && j === 0 ? 'lead' : 'text-[1.125rem] leading-[1.65] text-[#cfc8d9]'}>{p}</p>
                  ))}
                </div>
              ) : (
                <ul className="max-w-[42rem]">
                  {data.highlights.map((h) => (
                    <li key={h} className="lead border-b border-[var(--line)] py-4 first:pt-0 last:border-0">{h}</li>
                  ))}
                </ul>
              )}
            </div>
            {s?.shots && <Shots list={s.shots} />}
          </section>
        ))}
      </div>

      <Chapter sky="plum" label="Next project" className="py-28">
        <Link href={next.href!} className="group grid items-center gap-x-[5vw] gap-y-6 no-underline lg:grid-cols-[1.25fr_1fr]">
          <span>
            <span className="lead block text-mist">Next project</span>
            <Wing as="span" lines={[next.title]} from={62.5} to={125} className="mt-2 text-[clamp(1.6rem,9vw,2.8rem)] md:text-[clamp(2.8rem,7vw,7.6rem)] transition-colors duration-200 group-hover:text-straw" />
            <span className="lead mt-5 block max-w-[26em]">{next.desc}</span>
          </span>
          <FlockSpot form={next.form} className="mx-auto aspect-square w-[min(72vw,30rem)]" />
        </Link>
        <p className="mt-16 text-mist">
          Want a walkthrough, or curious how something was built? <Link href="/#contact" className="tlink text-bone">Drop me a line</Link>
        </p>
      </Chapter>
      <Footer />
    </main>
  )
}
