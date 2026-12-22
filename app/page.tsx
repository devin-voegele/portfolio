import type { Metadata } from 'next'
import { Hero } from '@/components/home/Hero'
import { About } from '@/components/home/About'
import { Rules } from '@/components/home/Rules'
import { Uncappd } from '@/components/home/Uncappd'
import { Work } from '@/components/home/Work'
import { Playground } from '@/components/home/Playground'
import { Stack } from '@/components/home/Stack'
import { Writing } from '@/components/home/Writing'
import { Contact } from '@/components/home/Contact'

export const metadata: Metadata = {
  openGraph: {
    type: 'profile',
    url: '/',
    title: 'Devin Vögele - Developer & Creative Technologist',
    description: 'Developer and creative technologist based in Switzerland, building premium web experiences, motorsport media platforms, and interactive tools.',
    siteName: 'Devin Vögele',
    locale: 'en_US',
    images: ['/opengraph-image'],
  },
}

export default function Home() {
  return (
    <main>
      <Hero />
      <About />
      <Rules />
      <Uncappd />
      <Work />
      <Playground />
      <Stack />
      <Writing />
      <Contact />
    </main>
  )
}
