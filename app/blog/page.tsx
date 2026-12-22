import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/site/Footer'
import { posts } from '@/lib/posts'
import { formatDate } from '@/lib/utils'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Writing on Next.js, WebGL and SEO',
  description:
    'Notes on Next.js, WebGL, SEO and debugging by Devin Vögele, a developer in Switzerland. Written while building, not after.',
  path: '/blog',
})

/** Plain on purpose: a list to read, no flock and no smooth scroll. */
export default function BlogPage() {
  return (
    <div className="flex min-h-svh flex-col justify-between">
      <main className="mx-auto w-full max-w-[44rem] px-gutter pb-24 pt-36">
        <h1 className="wing text-[clamp(2.9rem,8vw,5rem)] [font-stretch:112.5%]">Writing</h1>
        <p className="lead mt-5 text-mist">
          Notes on development, design, cloud and the occasional lap. Written while building, not after.
        </p>
        <ul className="mt-14">
          {posts.map((p) => (
            <li key={p.slug} className="border-t border-[var(--line)]">
              <Link href={`/blog/${p.slug}`} className="group block py-8 no-underline">
                <h2 className="m-0 text-[1.5rem] font-semibold leading-[1.2] tracking-[-0.02em] transition-colors duration-200 group-hover:text-straw">{p.title}</h2>
                <p className="mt-2 text-mist">{p.excerpt}</p>
                <p className="mt-3 text-[0.95rem] text-mist">
                  <time dateTime={p.date}>{formatDate(p.date)}</time>, {p.readingTime} read
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  )
}
