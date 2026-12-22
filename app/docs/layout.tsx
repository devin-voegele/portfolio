import Link from 'next/link'
import { getDocsHostInfo } from '@/lib/docs-host'
import { DocsBaseProvider } from '@/components/docs/DocsBase'
import { DocsSidebar } from '@/components/docs/DocsSidebar'
import { Logo } from '@/components/site/Logo'

export default async function DocsLayout({ children }: { children: React.ReactNode }) {
  const { basePath } = await getDocsHostInfo()
  const homeHref = basePath === '' ? 'https://www.voegele.dev' : '/'

  return (
    <DocsBaseProvider basePath={basePath}>
      {/* Docs have their own bar: the site nav's links would not work on the docs subdomain. */}
      <style>{`[data-site-header]{display:none!important}`}</style>
      <div className="px-gutter">
        <div className="hidden items-center justify-between border-b border-[var(--line)] py-4 md:flex">
          <Link href={homeHref} aria-label="Devin Vögele, home" className="-m-2 p-2"><Logo size={34} /></Link>
          <Link href={homeHref} className="tlink text-[0.95rem] font-medium">Back to voegele.dev</Link>
        </div>
        <div className="mx-auto max-w-[72rem] md:flex md:gap-14 md:py-12">
          <DocsSidebar />
          <main className="min-w-0 max-w-[46rem] flex-1 pb-20 pt-10 md:pt-0">{children}</main>
        </div>
      </div>
    </DocsBaseProvider>
  )
}
