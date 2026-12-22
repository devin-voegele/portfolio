import type { Metadata } from 'next'
import { Wing } from '@/components/site/Wing'
import { Blade } from '@/components/site/Blade'
import { FlockSpot } from '@/components/flock/FlockSpot'

export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <main className="relative flex min-h-svh flex-col justify-end px-gutter pb-16 pt-24">
      <FlockSpot form="murmur" fit="fill" className="!absolute inset-0 bottom-[30%]" />
      <div className="relative">
        <Wing as="h1" lines={['This bird', 'has flown.']} from={62.5} to={125} className="text-[clamp(2.3rem,12vw,3.4rem)] md:text-[clamp(3.4rem,9.4vw,10rem)]" />
        <p className="lead mt-6 max-w-[26em] text-mist">There is no page at this address. It may have moved, or it was never here.</p>
        <p className="mt-8"><Blade href="/">Back to the start</Blade></p>
      </div>
    </main>
  )
}
