import Link from 'next/link';
import type { Metadata } from 'next';
import { PART_DESCRIPTIONS } from '@/lib/parts';
import { pageMetadata } from '@/lib/site';
import { getPartsList, resolveRef, PartSummary } from '@/lib/data';
import SearchBar from '@/components/SearchBar';

// Popular topics, linked straight to the relevant code provision so they pass
// crawlable, keyword-rich internal links (search fallback only when no single
// provision fits the topic).
// Targets are article/subsection ids, resolved at build time so links always
// follow the current slugs and point at the article page when one exists.
const SUGGESTIONS: { label: string; refId?: string; href?: string; search?: boolean }[] = [
  { label: 'deck railing height', refId: '9.8.8.3' },
  { label: 'basement ceiling height', refId: '9.5.3.1' },
  { label: 'egress window', refId: '9.9.10.1' },
  { label: 'fire separation', refId: '9.10.9' },
  { label: 'stair rise and run', refId: '9.8.4' },
  { label: 'smoke alarm', refId: '9.10.19.1' },
  { label: 'secondary suite', href: '/search?q=secondary%20suite', search: true },
  { label: 'fire alarm requirements', refId: '9.10.18' },
];

export const metadata: Metadata = pageMetadata({
  title: 'Ontario Building Code 2024 in Plain English',
  description:
    'A fast, searchable, plain-English guide to the 2024 Ontario Building Code. Find any requirement by section number, topic, or keyword.',
  path: '/',
});

export default function HomePage() {
  const parts = getPartsList();
  const totalArticles = parts.reduce((sum: number, p: PartSummary) => sum + p.articleCount, 0);

  return (
    <div>
      {/* ── Hero ── */}
      <section className="bg-[#1a3a5c] text-white py-14 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-block bg-blue-500/20 text-blue-200 text-xs font-semibold px-3 py-1 rounded-full mb-4 tracking-wide uppercase">
            Updated to 2024 Code · Effective Jan 1, 2025
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">
            Ontario Building Code 2024
          </h1>
          <p className="text-blue-200 text-lg mb-8">
            {totalArticles.toLocaleString()} articles. Free, searchable, mobile-friendly.
          </p>

          <SearchBar />

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((s) => ({
              ...s,
              href: s.href ?? (s.refId ? resolveRef(s.refId)?.url : undefined),
            })).filter((s): s is typeof s & { href: string } => !!s.href).map((s) => (
              <Link
                key={s.label}
                href={s.href}
                rel={s.search ? 'nofollow' : undefined}
                className="text-xs bg-white/10 hover:bg-white/20 text-blue-100 px-3 py-1.5 rounded-full transition-colors"
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Parts grid ── */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-xl font-semibold text-slate-700 mb-6">Browse by Part</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {parts.map((p: PartSummary) => {
            return (
              <Link
                key={p.part}
                href={`/part-${p.part}`}
                className="part-card group relative"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded text-blue-600 bg-blue-50">
                    Part {p.part}
                  </span>
                  <span className="text-xs text-slate-400">
                    {p.articleCount.toLocaleString()} articles
                  </span>
                </div>
                <h3 className="font-semibold leading-snug transition-colors text-slate-800 group-hover:text-blue-700">
                  {p.partTitle}
                </h3>
                <p className="text-sm text-slate-500 mt-1 leading-snug">
                  {PART_DESCRIPTIONS[p.part]?.short ?? ''}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
