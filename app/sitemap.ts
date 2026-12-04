import type { MetadataRoute } from 'next';
import { getPartsList, getSectionsList, getExplainedArticles } from '@/lib/data';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const built = new Date().toISOString().slice(0, 10);
  const entries: MetadataRoute.Sitemap = [{ url: absoluteUrl('/'), lastModified: built }];

  for (const p of getPartsList()) {
    entries.push({ url: absoluteUrl(`/part-${p.part}/`), lastModified: built });
    for (const s of getSectionsList(p.part)) {
      if (s.articleCount === 0) continue; // empty/"Reserved" sections are noindex
      entries.push({ url: absoluteUrl(`/part-${p.part}/${s.slug}/`), lastModified: built });
    }
  }
  for (const c of getExplainedArticles()) {
    entries.push({
      url: absoluteUrl(c.url),
      lastModified: c.article.explanation?.lastReviewed || built,
    });
  }
  return entries;
}
