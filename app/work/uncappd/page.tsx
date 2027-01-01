import type { Metadata } from 'next'
import { CaseStudy, type CaseStudyData } from '@/components/work/CaseStudy'
import { pageMetadata } from '@/lib/seo'

const data: CaseStudyData = {
  slug: 'uncappd',
  about: 'https://uncappd.ch/#org',
  title: 'UNCAPPD',
  year: '2026',
  role: 'Co-founder, digital experience',
  summary:
    'UNCAPPD connects athletes with brands through sponsorships built on fit, not follower counts. I co-founded it and build its digital experience: the story site and the app behind the pilot.',
  stack: ['TypeScript', 'WebGL2', 'GSAP', 'Lenis', 'Vite', 'Next.js', 'React', 'Tailwind', 'Vitest'],
  status: 'Pre-launch. Story site and crew sign-in are live',
  url: 'https://uncappd.ch',
  links: [
    { label: 'Instagram', url: 'https://www.instagram.com/uncappdswitzerland/' },
    { label: 'TikTok', url: 'https://www.tiktok.com/@uncappd' },
  ],
  cover: {
    src: '/work/uncappd-hero.webp',
    alt: 'My concept for the UNCAPPD homepage: a skier in mid-air over a wordmark whose red letters climb like a mountain range, under the line “The place where everything begins.”',
    width: 2160,
    height: 1350,
  },
  sections: [
    {
      heading: 'What it is',
      paragraphs: [
        'Sport is expensive. Equipment, training, fees and travel add up long before anyone knows an athlete’s name, and being exceptionally good does not mean being seen. Good products can stay invisible too: we learned that the hard way, trying to build a clothing label.',
        'UNCAPPD is the place where both sides find each other. Athletes get money, equipment, products or services; brands get real content and reach in the communities they care about. It started in Switzerland at the end of summer 2026 under the name SWAPPD, and is being built in the open, with a founding crew and a hand-matched pilot first.',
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
        'uncappd.ch tells one story as you scroll: a 05:00 alarm nobody sees, a mountain, two worlds, the link between them, and a harpy eagle taking off. The footer brings you back with “Rewind to 05:00”.',
        'The picture above is my concept for a redesign, not the site that is live today. Its idea is in the name: no ceiling. As you scroll, one comes down on the wordmark, presses it flat, cracks where the letters push and bursts, and they shoot out past the top of the screen.',
        'Each letter is drawn in code for whatever height it has at that moment, so the word can be squashed, stand like a mountain range or close into one red wall. The flight of every shard depends on nothing but the scroll position: scroll back and the ceiling puts itself together again.',
        'The look is a Swiss sports poster, black-and-white cut-outs on flat colour. The story pictures are line reliefs with real depth, written in raw WebGL2, and a mountain biker rides up the six steps from stranger to partner. The concept ships about 55 KB of gzipped JavaScript and still works without WebGL, without JavaScript and with reduced motion.',
        'The site that is live on uncappd.ch today goes the other way: polished chrome lettering, a liquid cursor reveal and one particle field that turned into every chapter.',
        'It also explains the product honestly: the spotlight places are marked open instead of filled with invented athletes, and an interactive match score shows how fit is weighed.',
      ],
    },
    {
      heading: 'The app',
      paragraphs: [
        'The signed-in app covers three roles. Athletes see scored campaigns, apply, chat, deliver and confirm payment; brands write campaigns, browse athletes, invite and agree terms; the team reviews applications, records guardian consent, suggests matches and tunes the scoring weights. It runs in English and German.',
        'The rules live in one tested domain layer: contact details stay hidden until both sides say yes, brands never see an under-18 athlete before guardian consent is recorded, missing reach is shown as unknown rather than guessed, and UNCAPPD never holds money. Matching blocks on hard criteria first, then scores audience 30, sport and brand 25, goals 20, region 15 and reach 10, with 75 and up going on the shortlist.',
'Crew sign-in is live. The pilot comes next, and its first matches are made by hand.',
      ],
    },
  ],
  highlights: [
    'Co-founder; design and development of the full digital experience',
    'A wordmark without a fixed height, drawn letter by letter in code',
    'About 55 KB of gzipped JavaScript for the whole concept page, WebGL2 written by hand',
    'Consent and privacy rules enforced in a tested domain layer',
    'Fit scored first, reach last: 800 followers who live the sport can beat 50,000 who don’t',
  ],
}

export const metadata: Metadata = pageMetadata({
  title: 'UNCAPPD - Case Study',
  description:
    'UNCAPPD (formerly SWAPPD) connects athletes with brands through sponsorships built on fit. Devin Vögele is a co-founder and builds its story site and app.',
  path: `/work/${data.slug}`,
})

export default function Page() {
  return <CaseStudy data={data} />
}
