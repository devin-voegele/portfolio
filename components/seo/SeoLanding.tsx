import Link from 'next/link'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { Wire } from '@/components/site/Wire'
import { Blade } from '@/components/site/Blade'
import { Footer } from '@/components/site/Footer'
import { FlockSpot } from '@/components/flock/FlockSpot'
import { EMAIL, STUDIO } from '@/lib/projects'
import { SerpMock } from './SerpMock'
import { de, en, type Lang } from './copy'

/** The SEO services page in one language. All text lives in copy.ts. */
export function SeoLanding({ lang = 'en' }: { lang?: Lang }) {
  const c = lang === 'de' ? de : en
  const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent(c.mailSubject)}`
  const h2 = 'text-[clamp(1.9rem,10.4vw,2.8rem)] md:text-[clamp(2.4rem,5.5vw,6.4rem)]'

  return (
    <main>
      <Chapter label={c.hero.pill} className="flex min-h-svh flex-col justify-center pb-16 pt-24">
        <div className="grid items-center gap-x-[3vw] gap-y-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="order-2 lg:order-1">
            {/* the service name is part of the h1, so the heading carries the search terms */}
            <h1 className="m-0">
              <span className="lead mb-4 block font-medium text-petrol">{c.hero.pill}</span>
              <Wing as="span" lines={[c.hero.titleTop, c.hero.titleCover]} from={62.5} to={125} className={c.hero.titleClass} />
            </h1>
            <p className="lead mt-7 max-w-[31em]">{c.hero.tagline}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Blade href={mailto}>{c.hero.primary}</Blade>
              <a href="#services" className="tlink font-medium">{c.hero.secondary}</a>
              <Link href={c.hero.switchHref} hrefLang={lang === 'en' ? 'de' : 'en'} className="tlink font-medium">{c.hero.switchLabel}</Link>
            </div>
          </div>
          <FlockSpot form="seo" className="order-1 mx-auto aspect-square w-[min(70vw,24rem)] lg:order-2 lg:w-full lg:max-w-none" />
        </div>
      </Chapter>

      <Chapter id="services" sky="plum" label={c.tracks.title} className="py-28">
        <Wing lines={[c.tracks.title]} to={112.5} className={h2} />
        <p className="lead mt-6 max-w-[34em] text-mist">{c.tracks.blurb}</p>
        <div className="mt-16 grid gap-x-[6vw] gap-y-20 lg:grid-cols-2">
          {c.tracks.items.map((t) => (
            <div key={t.label}>
              <p className="text-petrol">{t.label}</p>
              <h3 className="m-0 mt-1 text-[clamp(1.8rem,2.7vw,2.7rem)] font-semibold leading-[1.08] tracking-[-0.03em]">{t.title}</h3>
              <p className="mt-4 max-w-[32em] text-mist lg:min-h-[5em]">{t.intro}</p>
              <ul className="mt-7">
                {t.items.map((item) => (
                  <li key={item}>
                    <Wire />
                    <p className="max-w-[36em] py-3.5">{item}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Chapter>

      <Chapter label={c.process.title} className="py-32">
        <Wing lines={[c.process.title]} to={100} wrap className={h2} />
        <FlockSpot form="wires" fit="fill" className="mt-6 pt-20">
          <Wire perch />
          <ol className="grid gap-x-[3.5vw] gap-y-10 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {c.process.steps.map((s, i) => (
              <li key={s.title}>
                <h3 className="m-0 text-[1.6rem] font-semibold tracking-[-0.025em]"><span className="text-petrol">{i + 1}</span>&ensp;{s.title}</h3>
                <p className="mt-2 max-w-[24em] text-mist">{s.text}</p>
              </li>
            ))}
          </ol>
        </FlockSpot>
      </Chapter>

      <Chapter sky="petrol" label={c.honesty.label} className="flex min-h-svh flex-col justify-end pb-24 pt-24">
        <FlockSpot form="murmur" fit="fill" className="min-h-[36svh] flex-1" />
        <Wing lines={[c.honesty.line1, c.honesty.line2]} to={100} wrap className="text-[clamp(1.8rem,10vw,2.8rem)] md:text-[clamp(2.8rem,6.2vw,6.6rem)]" />
        <p className="lead mt-7 max-w-[34em]">{c.honesty.text}</p>
      </Chapter>

      <Chapter label={c.proof.title} className="py-32">
        <Wing lines={[c.proof.title]} to={87.5} wrap className="text-[clamp(1.9rem,10vw,2.6rem)] md:text-[clamp(2.6rem,5.6vw,6rem)]" />
        <div className="mt-14 grid items-start gap-x-[6vw] gap-y-14 lg:grid-cols-[1fr_1.05fr]">
          <div className="lg:sticky lg:top-24"><SerpMock c={c.serp} /></div>
          <ul>
            {c.proof.items.map((p) => (
              <li key={p.title}>
                <Wire />
                <div className="pb-9 pt-5">
                  <h3 className="m-0 text-[1.6rem] font-semibold leading-tight tracking-[-0.025em]">{p.title}</h3>
                  <p className="mt-2 max-w-[34em] text-mist">{p.text}</p>
                  {p.href && <p className="mt-4 font-medium"><Link href={p.href} className="tlink">{c.proof.caseStudy}<span className="sr-only">: {p.title}</span></Link></p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Chapter>

      {/* Native <details>: the answers are in the server HTML for crawlers and AI
          answer engines, and open without JavaScript. Same text as the FAQPage schema. */}
      <Chapter id="faq" sky="plum" label={c.faq.title} className="grid gap-x-[5vw] gap-y-10 py-32 lg:grid-cols-[1fr_1.5fr]">
        <Wing lines={c.faq.title.split(' ')} to={100} className="text-[clamp(2.4rem,5vw,5.2rem)] lg:sticky lg:top-24 lg:self-start" />
        <div>
          {c.faq.items.map((f) => (
            <details key={f.q} className="group">
              <summary className="block cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <Wire />
                <span className="flex items-baseline justify-between gap-6 py-5">
                  <h3 className="m-0 text-[1.35rem] font-semibold leading-snug tracking-[-0.02em]">{f.q}</h3>
                  <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 shrink-0 translate-y-0.5 transition-transform duration-500 ease-wing group-open:rotate-180">
                    <path d="M1 4h6l5 12 5-12h6L12 21z" fill="currentColor" />
                  </svg>
                </span>
              </summary>
              <p className="max-w-[40em] pb-7 text-mist">{f.a}</p>
            </details>
          ))}
        </div>
      </Chapter>

      <Chapter sky="violet" label={c.closing.label} className="flex min-h-svh flex-col !px-0 pt-32 text-white">
        <div className="flex-1 px-gutter">
          <FlockSpot form="wires" fit="fill" className="pb-1">
            <Wing lines={[c.closing.line1, c.closing.line2]} from={62.5} to={lang === 'de' ? 112.5 : 137.5} className={lang === 'de' ? 'text-[7.8vw] md:text-[clamp(2.8rem,8vw,9rem)]' : 'text-[9.4vw] md:text-[clamp(3.4rem,9.6vw,11rem)]'} />
            <div className="pt-24"><Wire perch /></div>
          </FlockSpot>
          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-8 py-12">
            <div>
              <p className="lead max-w-[32em]">{c.closing.text}</p>
              <p className="mt-5 max-w-[36em]">
                {c.closing.studio}{' '}
                <a href={lang === 'de' ? `${STUDIO}de/` : STUDIO} target="_blank" rel="noopener" className="tlink font-medium">{c.closing.studioLink}</a>
              </p>
            </div>
            <Blade href={mailto} tone="night">{c.closing.cta}</Blade>
          </div>
        </div>
        <Footer onViolet />
      </Chapter>
    </main>
  )
}
