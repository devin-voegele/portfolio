import type { Metadata } from 'next'
import { SignalPit } from '@/components/lab/SignalPit'
import { Wing } from '@/components/site/Wing'
import { Wire } from '@/components/site/Wire'
import { Footer } from '@/components/site/Footer'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Signal Pit, a WebGL Physics Toy',
  description:
    'Interactive experiments. Signal Pit: a Three.js × Rapier physics toy. The cursor is a force field, a click is a shockwave, and gravity is a suggestion.',
  path: '/lab',
})

export default function LabPage() {
  return (
    <main className="pt-24">
      <div className="flex flex-wrap items-end justify-between gap-x-[5vw] gap-y-5 px-gutter pt-6">
        <Wing as="h1" lines={['Signal Pit']} from={62.5} to={125} className="text-[clamp(2.6rem,13vw,4rem)] md:text-[clamp(4rem,8.4vw,9rem)]" />
        <p className="lead max-w-[20em] pb-2">
          Something to throw around. Your cursor is a force field, a click is a shockwave, and gravity is a suggestion.
        </p>
      </div>
      <SignalPit height="max(420px, 72svh)" />
      <div className="px-gutter">
        <Wire />
        <p className="max-w-[44rem] pt-5 text-mist">
          130 bodies in two instanced draw calls, simulated by Rapier in WebAssembly and drawn with Three.js. When
          everything has settled, the simulation goes to sleep and costs nothing until you touch it again.
        </p>
      </div>
      <Footer />
    </main>
  )
}
