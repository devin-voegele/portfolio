import Link from 'next/link'
import type { PostMeta } from '@/lib/posts'
import { Footer } from '@/components/site/Footer'
import { formatDate } from '@/lib/utils'

/**
 * Shared article shell for blog posts: date line, title, prose body,
 * BlogPosting JSON-LD wired to the site-wide Person entity.
 */
export function PostLayout({ meta, children }: { meta: PostMeta; children: React.ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: meta.title,
    description: meta.excerpt,
    datePublished: meta.date,
    dateModified: meta.date,
    url: `https://www.voegele.dev/blog/${meta.slug}`,
    mainEntityOfPage: `https://www.voegele.dev/blog/${meta.slug}`,
    inLanguage: 'en',
    author: { '@id': 'https://www.voegele.dev/#person' },
    publisher: { '@id': 'https://www.voegele.dev/#person' },
  }

  return (
    <div className="flex min-h-svh flex-col justify-between">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto w-full max-w-[44rem] px-gutter pb-20 pt-32">
        <header className="pb-10">
          <p className="text-mist">
            <Link href="/blog" className="tlink text-bone">Writing</Link>
            <span className="px-2" aria-hidden>/</span>
            <time dateTime={meta.date}>{formatDate(meta.date)}</time>, {meta.readingTime} read
          </p>
          <h1 className="mt-6 text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1.08] tracking-[-0.035em]">{meta.title}</h1>
          <p className="lead mt-5 text-mist">{meta.excerpt}</p>
        </header>
        <article className="prose-dv">{children}</article>
        <p className="mt-14 border-t border-[var(--line)] pt-6 text-mist">
          Written by <Link href="/" className="tlink text-bone">Devin Vögele</Link>, developer &amp; creative technologist in Switzerland.
        </p>
      </main>
      <Footer />
    </div>
  )
}
