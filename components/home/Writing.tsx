import Link from 'next/link'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { Wire } from '@/components/site/Wire'
import { posts } from '@/lib/posts'
import { formatDate } from '@/lib/utils'

export function Writing() {
  return (
    <Chapter id="writing" label="Writing" className="grid gap-x-[5vw] gap-y-10 py-36 lg:grid-cols-[1fr_1.35fr]">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <Wing lines={['Notes from', 'the build.']} to={100} className="text-[clamp(2.6rem,5vw,5.2rem)]" />
        <p className="lead mt-5 max-w-[22em] text-mist">Written while building, not after.</p>
        <p className="mt-6 font-medium"><Link href="/blog" className="tlink">All writing</Link></p>
      </div>
      <ul>
        {posts.map((p) => (
          <li key={p.slug}>
            <Wire />
            <Link href={`/blog/${p.slug}`} className="group block py-7 no-underline">
              <h3 className="text-[1.45rem] font-semibold leading-tight tracking-[-0.02em] transition-colors duration-200 group-hover:text-straw">{p.title}</h3>
              <p className="mt-2 max-w-[38em] text-mist">{p.excerpt}</p>
              <p className="mt-3 text-[0.95rem] text-mist">
                <time dateTime={p.date}>{formatDate(p.date)}</time>, {p.readingTime} read
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </Chapter>
  )
}
