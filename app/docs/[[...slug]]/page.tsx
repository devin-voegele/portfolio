import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { docHref, getDoc, slugFromParam, flatDocs } from '@/lib/docs'
import { pageMetadata } from '@/lib/seo'
import { docContent } from '@/components/docs/content'
import { DocPager } from '@/components/docs/DocPager'

type Params = { slug?: string[] }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const s = slugFromParam(slug)
  const doc = getDoc(s)
  if (!doc) return {}
  return {
    ...pageMetadata({
      title: doc.slug === '' ? 'How This Site Is Built' : `${doc.title} - Docs`,
      description: doc.description,
      path: docHref(s),
      type: 'article',
    }),
    ...(doc.noindex && { robots: { index: false, follow: true } }),
  }
}

export const dynamicParams = false
export const generateStaticParams = () => flatDocs.map((d) => ({ slug: d.slug ? d.slug.split('/') : [] }))

export default async function DocPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const s = slugFromParam(slug)
  const doc = getDoc(s)
  const body = docContent[s]
  if (!doc || !body) notFound()

  const idx = flatDocs.findIndex((p) => p.slug === s)
  const prev = idx > 0 ? flatDocs[idx - 1] : undefined
  const next = idx >= 0 && idx < flatDocs.length - 1 ? flatDocs[idx + 1] : undefined

  return (
    <article>
      <h1 className="m-0 text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.035em]">{doc.title}</h1>
      <p className="lead mb-10 mt-4 text-mist">{doc.description}</p>

      <div className="prose-dv">{body}</div>

      <DocPager prev={prev} next={next} />
    </article>
  )
}
