import { MetadataRoute } from 'next';
import { flatDocs, docHref } from '@/lib/docs';
import { posts } from '@/lib/posts';
import { HOME_UPDATED } from '@/lib/seo';

const baseUrl = 'https://www.voegele.dev';

// Only real, crawlable routes — Google ignores #fragment URLs. Google also
// ignores priority/changefreq and distrusts a lastmod that changes on every
// build, so only pages with a real date carry one.
export default function sitemap(): MetadataRoute.Sitemap {
  const latestPost = posts[0]?.date;

  return [
    { url: baseUrl, lastModified: new Date(HOME_UPDATED) },
    { url: `${baseUrl}/blog`, ...(latestPost && { lastModified: new Date(latestPost) }) },
    ...posts.map((p) => ({ url: `${baseUrl}/blog/${p.slug}`, lastModified: new Date(p.date) })),
    ...['/seo', '/de/seo'].map((path) => ({
      url: `${baseUrl}${path}`,
      alternates: { languages: { en: `${baseUrl}/seo`, de: `${baseUrl}/de/seo` } },
    })),
    { url: `${baseUrl}/work/uncappd`, lastModified: new Date('2026-12-22') },
    { url: `${baseUrl}/work/metafix` },
    { url: `${baseUrl}/work/floor13`, lastModified: new Date('2027-01-01') },
    { url: `${baseUrl}/work/formulagod` },
    { url: `${baseUrl}/work/getmoneymap` },
    { url: `${baseUrl}/lab` },
    ...flatDocs.filter((d) => !d.noindex).map((d) => ({ url: baseUrl + docHref(d.slug) })),
  ];
}
