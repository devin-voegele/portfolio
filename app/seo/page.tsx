import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { SeoLanding } from '@/components/seo/SeoLanding'
import { SEO_LANGUAGES, seoJsonLd, seoMeta } from '@/components/seo/schema'

export const metadata: Metadata = pageMetadata({ ...seoMeta.en, languages: SEO_LANGUAGES })

export default function SeoPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(seoJsonLd('en')).replace(/</g, '\\u003c') }}
      />
      <SeoLanding lang="en" />
    </>
  )
}
