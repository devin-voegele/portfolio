import type { Metadata } from 'next'
import { CaseStudy, type CaseStudyData } from '@/components/work/CaseStudy'
import { pageMetadata } from '@/lib/seo'

const data: CaseStudyData = {
  slug: 'swappd',
  title: 'SWAPPD',
  year: '2026',
  role: 'Co-founder · Digital experience',
  summary:
    'SWAPPD connects athletes with brands through sponsorships built on fit, not follower counts. I co-founded it and build its digital experience: the story site at swappd.ch and the app behind the pilot.',
  stack: ['TypeScript', 'WebGL2', 'GSAP', 'Lenis', 'Vite', 'Next.js', 'React', 'Tailwind', 'Vitest'],
  status: 'Pre-launch · story site live, app in development',
  url: 'https://swappd.ch',
  links: [
    { label: 'Instagram', url: 'https://www.instagram.com/swappdswitzerland' },
    { label: 'TikTok', url: 'https://www.tiktok.com/@swappdswitzerland' },
  ],
  cover: {
    src: '/work/swappd.png',
    alt: 'SWAPPD in polished chrome lettering, with the line “The place where everything begins.”',
  },
  sections: [
    {
      heading: 'What it is',
      paragraphs: [
        'Sport is expensive. Equipment, training, fees and travel add up long before anyone knows an athlete’s name, and being exceptionally good does not mean being seen. Good products can stay invisible too: we learned that the hard way, trying to build a clothing label.',
        'SWAPPD is the place where both sides find each other. Athletes get money, equipment, products or services; brands get real content and reach in the communities they care about. It started in Switzerland at the end of summer 2026 and is being built in the open, with a founding crew and a hand-matched pilot first.',
      ],
    },
    {
      heading: 'My role',
      paragraphs: [
        'I am a co-founder and the developer behind the digital experience: brand on screen, the public site, and the product itself. That means designing and building both, and turning the founding ideas into rules the software can actually enforce.',
      ],
    },
    {
      heading: 'The story site',
      paragraphs: [
        'swappd.ch is one scrolling story told in chapters. It opens on a 05:00 alarm, the hour nobody sees, and the same image returns in the preloader, the first chapter and the footer’s “Rewind to 05:00”.',
        'The centrepieces are written in raw WebGL2 rather than a 3D library: polished-chrome SWAPPD lettering with a bevel built from a distance field, a 3D chrome version of the mark, a liquid cursor reveal over the hero photo, contour-line backdrops, and one particle field that becomes the alarm clock, a mountain, two worlds, a link and a harpy eagle as you scroll. GSAP and Lenis drive the choreography. The whole page ships about 68 KB of gzipped JavaScript, and the lettering still shows without WebGL.',
        'It also explains the product honestly: the spotlight places are marked open instead of filled with invented athletes, and an interactive match score shows how fit is weighed.',
      ],
    },
    {
      heading: 'The app',
      paragraphs: [
        'The signed-in app covers three roles. Athletes see scored campaigns, apply, chat, deliver and confirm payment; brands write campaigns, browse athletes, invite and agree terms; the team reviews applications, records guardian consent, suggests matches and tunes the scoring weights. It runs in English and German.',
        'The rules live in one tested domain layer: contact details stay hidden until both sides say yes, brands never see an under-18 athlete before guardian consent is recorded, missing reach is shown as unknown rather than guessed, and SWAPPD never holds money. Matching blocks on hard criteria first, then scores audience 30, sport and brand 25, goals 20, region 15 and reach 10, with 75 and up going on the shortlist.',
        'Today it is a working prototype on sample data. Real sign-in, a database with row-level security and a written guardian-consent process come before real people use it.',
      ],
    },
  ],
  highlights: [
    'Co-founder; design and development of the full digital experience',
    'Chrome lettering, 3D mark, liquid reveal and story particles in raw WebGL2',
    'About 68 KB of gzipped JavaScript for the whole story page',
    'Consent and privacy rules enforced in a tested domain layer',
    'Fit scored first, reach last: 800 followers who live the sport can beat 50,000 who don’t',
  ],
}

export const metadata: Metadata = pageMetadata({
  title: 'SWAPPD — Case Study',
  description:
    'SWAPPD connects athletes with brands through sponsorships built on fit. Devin Vögele is a co-founder and builds its story site and app.',
  path: `/work/${data.slug}`,
})

export default function Page() {
  return <CaseStudy data={data} />
}
