import type { Metadata } from 'next'
import { Hero } from '@/components/fg/sections/Hero'
import { Numbers } from '@/components/fg/sections/Numbers'
import { GlobalReach } from '@/components/fg/sections/GlobalReach'
import { About } from '@/components/fg/sections/About'
import { Venture } from '@/components/fg/sections/Venture'
import { Statement } from '@/components/fg/sections/Statement'
import { Find } from '@/components/fg/sections/Find'
import { Stack } from '@/components/fg/sections/Stack'
import { Work } from '@/components/fg/sections/Work'
import { LabSection } from '@/components/sections/LabSection'
import { Writing } from '@/components/fg/sections/Writing'
import { Cta } from '@/components/fg/sections/Cta'
import { Contact } from '@/components/fg/sections/Contact'
import { Footer } from '@/components/sections/Footer'
import { SocialDock } from '@/components/fg/SocialDock'
import { LoadingScreen } from '@/components/fg/LoadingScreen'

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
    <div className="bg-black text-white min-h-screen overflow-x-hidden">
      <LoadingScreen />
      <SocialDock />
      <main>
        <Hero />
        <Numbers />
        <GlobalReach />
        <About />
        <Venture />
        <Statement />
        <Find />
        <Stack />
        <Work />
        <LabSection />
        <Writing />
        <Cta />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
