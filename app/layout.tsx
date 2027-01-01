import type { Metadata, Viewport } from "next";
import { geistSans, geistMono, display } from "./fonts";
import "./globals.css";
import { PerfProvider } from "@/components/providers/PerfProvider";
import { Nav } from "@/components/site/Nav";
import { FlockStage } from "@/components/flock/FlockStage";
import { HOME_UPDATED } from "@/lib/seo";

export const viewport: Viewport = {
  themeColor: "#0b0912",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.voegele.dev"),
  title: {
    default: "Devin Vögele - Developer & Creative Technologist",
    template: "%s | Devin Vögele"
  },
  description: "Developer and creative technologist based in Switzerland, building premium web experiences, motorsport media platforms, and interactive tools.",
  keywords: [
    "Devin Vögele",
    "Devin Voegele",
    "Developer",
    "Creative Technologist",
    "Platform Development",
    "Platform Developer",
    "PwC Switzerland",
    "Web Developer",
    "Next.js Developer",
    "React Developer",
    "Cloud",
    "DevOps",
    "Zürich",
    "Switzerland",
    "Motorsport"
  ],
  authors: [{ name: "Devin Vögele", url: "https://www.voegele.dev" }],
  creator: "Devin Vögele",
  publisher: "Devin Vögele",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "profile",
    locale: "en_US",
    url: "https://www.voegele.dev",
    siteName: "Devin Vögele",
    title: "Devin Vögele - Developer & Creative Technologist",
    description: "Developer and creative technologist based in Switzerland, building premium web experiences, motorsport media platforms, and interactive tools.",
    firstName: "Devin",
    lastName: "Vögele",
  },
  twitter: {
    card: "summary_large_image",
    title: "Devin Vögele - Developer & Creative Technologist",
    description: "Developer and creative technologist based in Switzerland, building premium web experiences, motorsport media platforms, and interactive tools.",
    creator: "@devinvoegele",
  },
  alternates: {
    canonical: "./",
  },
  category: "technology",
};

// Person + WebSite entity graph. The Person node is the signal Google's
// Knowledge Graph reconciles against — keep name, jobTitle, sameAs and
// url consistent with LinkedIn/GitHub so the panel picks up "Developer",
// not stale third-party labels.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://www.voegele.dev/#person",
      "name": "Devin Vögele",
      "alternateName": ["Devin Voegele", "Devin Vogele"],
      "givenName": "Devin",
      "familyName": "Vögele",
      "birthDate": "2008-12-01",
      "jobTitle": "Developer & Creative Technologist",
      "description":
        "Developer and creative technologist based in Switzerland, working in platform development at PwC Switzerland — web experiences, cloud, automation and identity.",
      "url": "https://www.voegele.dev",
      "image": "https://www.voegele.dev/opengraph-image",
      "email": "devin.voegele@microsun.ch",
      "worksFor": {
        "@type": "Organization",
        "name": "PwC Switzerland",
        "url": "https://www.pwc.ch"
      },
      "address": { "@type": "PostalAddress", "addressLocality": "Würenlos", "addressCountry": "CH" },
      "nationality": { "@type": "Country", "name": "Switzerland" },
      "sameAs": [
        "https://github.com/devin-voegele/",
        "https://www.linkedin.com/in/devin-voegele-2a5989293",
        "https://www.instagram.com/devinvoe/",
        "https://www.wikidata.org/wiki/Q137946248"
      ],
      "knowsAbout": [
        "Web Development", "Next.js", "TypeScript", "React", "Cloud Computing",
        "DevOps", "Kubernetes", "CI/CD", "Identity & Access Management",
        "Motion Design", "Motorsport Media"
      ],
      "mainEntityOfPage": { "@id": "https://www.voegele.dev/#profilepage" }
    },
    {
      // same @id as uncappd.ch's own graph, so both sites describe one entity
      "@type": "Organization",
      "@id": "https://uncappd.ch/#org",
      "name": "UNCAPPD",
      "alternateName": "Swappd",
      "url": "https://uncappd.ch/",
      "description": "Swiss project connecting athletes with brands through sports sponsorships built on fit, not follower counts.",
      "foundingDate": "2026",
      "foundingLocation": { "@type": "Country", "name": "Switzerland" },
      "founder": { "@id": "https://www.voegele.dev/#person" }
    },
    {
      "@type": "WebSite",
      "@id": "https://www.voegele.dev/#website",
      "url": "https://www.voegele.dev",
      "name": "Devin Vögele - Portfolio",
      "publisher": { "@id": "https://www.voegele.dev/#person" },
      "inLanguage": "en"
    },
    {
      "@type": "ProfilePage",
      "@id": "https://www.voegele.dev/#profilepage",
      "url": "https://www.voegele.dev",
      "dateCreated": "2026-01-31",
      "dateModified": HOME_UPDATED,
      "mainEntity": { "@id": "https://www.voegele.dev/#person" },
      "isPartOf": { "@id": "https://www.voegele.dev/#website" }
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-sky="night" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${display.variable}`}>
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <PerfProvider>
          <FlockStage />
          <Nav />
          <div id="content" tabIndex={-1} className="page outline-none">{children}</div>
        </PerfProvider>
      </body>
    </html>
  );
}
