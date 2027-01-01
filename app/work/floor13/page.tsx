import type { Metadata } from 'next'
import { CaseStudy, type CaseStudyData } from '@/components/work/CaseStudy'
import { pageMetadata } from '@/lib/seo'

const wide = (name: string, alt: string) => ({ src: `/work/floor13/${name}.webp`, alt, width: 1600, height: 1000 })
const phone = (name: string, alt: string) => ({ src: `/work/floor13/${name}.webp`, alt, width: 780, height: 1560 })

const data: CaseStudyData = {
  slug: 'floor13',
  title: 'Floor 13',
  about: {
    '@type': 'Organization',
    '@id': 'https://floor13.studio/#studio',
    name: 'Floor 13',
    url: 'https://floor13.studio/',
    founder: { '@id': 'https://www.voegele.dev/#person' },
  },
  year: '2027',
  role: 'Founder, design and development',
  summary:
    'My small web design studio, and the website it lives in: a lift you ride by scrolling. Every floor is a different 3D world, and every floor has a job.',
  stack: ['three.js', 'WebGL', 'TypeScript', 'Vite', 'Blender'],
  status: 'Live, in English and German',
  url: 'https://floor13.studio',
  links: [{ label: 'Auf Deutsch', url: 'https://floor13.studio/de/' }],
  cover: {
    src: '/work/floor13/lobby.webp',
    alt: 'The lobby of Floor 13: a steel lift between a giant striped 12 and 14, with a handwritten 13 taped to its doors',
    width: 2160,
    height: 1350,
  },
  sections: [
    {
      heading: 'The idea',
      paragraphs: [
        'Many buildings leave out the 13th floor. My studio moved in. The website is that building’s lift: you scroll, the doors close, and they open again on something completely different.',
        'It still has to work as a studio’s website, so every floor does a job. The prices stand on the shelves of a supermarket. The way I work is a staircase that ends where it starts. The contact form is a sheet of paper on the roof: it folds itself into a plane, flies off and opens your mail app.',
      ],
      shots: [
        wide('prices', 'Floor 8: a yellow supermarket shelf with a tin called One Page and a cereal box called Whole Site'),
        wide('stairs', 'Floor 11: little figures carrying website parts up an impossible staircase'),
      ],
    },
    {
      heading: 'Rooms made in Blender',
      paragraphs: [
        'Everything you could touch in a real building should look real. The lift, the office, the flooded corridor, the supermarket, my room and the roof are modelled and lit in Blender. Their light is calculated once and painted onto the shapes, so they look real in the browser and leave a phone very little to work out.',
        'My room is lit twice, once with the lamp on and once with it off, because visitors can switch it. Three floors stay drawings on purpose: one is clay, one is a single pen line and one is the staircase. Those are drawn by code while you look at them.',
      ],
      shots: [
        wide('office', 'Floor 4: an endless beige office where every screen shows the same website'),
        wide('room', 'Floor 13: my room with a striped wall, a bike, a racing seat and a desk, seen like a doll’s house'),
      ],
    },
    {
      heading: 'Phones get their own version',
      paragraphs: [
        'A long 3D page is hard work on a phone, so there it behaves differently. One swipe is one stop, the ride plays by itself, and every text fits the part of the screen that the browser’s bars never cover.',
        'Only the floors next to you are kept in memory. If a phone can’t keep up, the picture gets a little softer instead of slower. On the first real phone I tested it ran at 60 frames per second on every floor.',
      ],
      shots: [
        phone('m-lobby', 'The lobby on a phone'),
        phone('m-prices', 'The supermarket floor on a phone'),
        phone('m-room', 'My room on floor 13 on a phone'),
      ],
    },
    {
      heading: 'And without 3D',
      paragraphs: [
        'With reduced motion, without 3D or without JavaScript, the same texts appear as an ordinary page. They are plain HTML, so search engines can read them too.',
        'English and German come from the same page. Change an English sentence and the build stops until the German one has been changed as well.',
      ],
    },
  ],
  highlights: [
    'Nine stops, and one you have to find yourself',
    'Rooms modelled and lit in Blender, shown with three.js',
    'Its own version for phones: one swipe, one stop',
    'Checked in Chrome, Firefox and WebKit, and without 3D',
  ],
}

export const metadata: Metadata = pageMetadata({
  title: 'Floor 13 - Case Study',
  description: data.summary,
  path: `/work/${data.slug}`,
})

export default function Page() {
  return <CaseStudy data={data} />
}
