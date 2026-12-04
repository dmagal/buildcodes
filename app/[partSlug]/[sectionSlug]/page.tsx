import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getPart, getSection, getSectionsList, getAllSectionSlugs, slugToSectionId, partNumFromSectionSlug, articleAnchor, articleUrl, sectionArticleCount, sectionHasExplanations } from '@/lib/data';
import { Subsection, Article } from '@/lib/types';
import ArticleBody from '@/components/ArticleBody';
import JsonLd from '@/components/JsonLd';
import { pageMetadata, breadcrumbJsonLd, trimDescription } from '@/lib/site';
import RelatedArticles from '@/components/RelatedArticles';

interface Props {
  params: { partSlug: string; sectionSlug: string };
}

export async function generateStaticParams() {
  return getAllSectionSlugs().map(({ partNum, sectionSlug }) => ({
    partSlug: `part-${partNum}`,
    sectionSlug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // Derive partNum from sectionSlug in case partSlug param is missing (Next.js static export bug)
  const partNum = params.partSlug?.replace(/^part-/, '') || partNumFromSectionSlug(params.sectionSlug);
  const sectionId = slugToSectionId(params.sectionSlug);
  const section = getSection(partNum, sectionId);
  if (!section) return {};
  const subTitles = section.subsections.slice(0, 5).map((s) => s.title).filter(Boolean);
  const covers = subTitles.length >= 2
    ? ` Covers ${subTitles.slice(0, -1).join(', ')} and ${subTitles[subTitles.length - 1]}.`
    : subTitles.length === 1 ? ` Covers ${subTitles[0]}.` : '';
  const explained = sectionHasExplanations(section) ? ' Includes plain-English explanations.' : '';
  return pageMetadata({
    title: `Section ${section.id} ${section.title} — Ontario Building Code 2024`,
    description: trimDescription(
      `Ontario Building Code 2024, Section ${section.id}: ${section.title}.${covers}${explained} Full official text.`,
      200
    ),
    path: `/part-${partNum}/${params.sectionSlug}/`,
    noindex: sectionArticleCount(section) === 0,
  });
}

export default function SectionPage({ params }: Props) {
  // Derive partNum from sectionSlug as fallback — Next.js static export doesn't always pass parent params
  const partNum = params.partSlug?.replace(/^part-/, '') || partNumFromSectionSlug(params.sectionSlug);
  const sectionId = slugToSectionId(params.sectionSlug);
  const part = getPart(partNum);
  const section = getSection(partNum, sectionId);
  if (!part || !section) notFound();

  const articleCount = sectionArticleCount(section);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <JsonLd data={breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: `Part ${part.part}: ${part.partTitle}`, path: `/part-${part.part}/` },
        { name: `${section.id} ${section.title}`, path: `/part-${part.part}/${params.sectionSlug}/` },
      ])} />
      <nav className="text-sm text-slate-500 mb-6 flex items-center gap-2 flex-wrap">
        <Link href="/" className="hover:text-blue-600">Home</Link>
        <span>›</span>
        <Link href={`/part-${part.part}`} className="hover:text-blue-600">
          Part {part.part}: {part.partTitle}
        </Link>
        <span>›</span>
        <span className="text-slate-800">{section.id}</span>
      </nav>

      <div className="flex gap-8 items-start">
        <aside className="hidden lg:block w-56 flex-shrink-0 sticky top-6 self-start">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">In this section</p>
          <nav className="space-y-1">
            {section.subsections.map((sub: Subsection) => (
              <a key={sub.id} href={`#sub-${sub.id.replace(/\./g, '-')}`}
                 className="flex items-start gap-2 text-sm text-slate-500 hover:text-blue-600 py-1 transition-colors leading-snug">
                <span className="font-mono text-xs text-slate-400 flex-shrink-0 mt-0.5">{sub.id}</span>
                <span>{sub.title}</span>
              </a>
            ))}
          </nav>
        </aside>

        <div className="flex-1 min-w-0">
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <span className="font-mono text-sm font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded">
                {section.id}
              </span>
              <span className="text-sm text-slate-400">
                {articleCount} articles · {section.subsections.length} subsections
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{section.title}</h1>
          </div>

          <div className="space-y-10">
            {section.subsections.map((sub: Subsection) => (
              <div key={sub.id} id={`sub-${sub.id.replace(/\./g, '-')}`} className="scroll-mt-4">
                <div className="flex items-baseline gap-3 mb-4 pb-2 border-b-2 border-slate-200">
                  <span className="font-mono text-sm font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded flex-shrink-0">
                    {sub.id}
                  </span>
                  <h2 className="text-lg font-semibold text-slate-800">{sub.title}</h2>
                </div>

                <div className="space-y-4">
                  {(sub.articles ?? []).map((article: Article) => (
                    <div key={article.id} id={articleAnchor(article.id)}
                         className="scroll-mt-4 bg-white rounded-lg border border-slate-200 p-5 shadow-sm hover:border-slate-300 transition-colors">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-start gap-3">
                          <span className="article-id flex-shrink-0">{article.id}</span>
                          <h3 className="font-semibold text-slate-800 leading-snug">
                            {article.explanation ? (
                              <Link href={articleUrl(part.part, section, article)}
                                    className="hover:text-blue-700 hover:underline">
                                {article.title}
                              </Link>
                            ) : article.title}
                          </h3>
                        </div>
                        <a href={`#${articleAnchor(article.id)}`}
                           className="text-slate-300 hover:text-blue-400 flex-shrink-0 mt-0.5 transition-colors"
                           title={`Link to ${article.id}`} aria-label={`Link to article ${article.id}`}>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/>
                          </svg>
                        </a>
                      </div>

                      {article.explanation && (
                        <div className="mb-4 rounded-md border border-blue-100 bg-blue-50/60 px-4 py-3">
                          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1">In plain English</p>
                          <p className="text-sm text-slate-700 leading-relaxed">{article.explanation.summary}</p>
                          <Link href={articleUrl(part.part, section, article)}
                                className="inline-block mt-2 text-sm text-blue-600 hover:text-blue-800 hover:underline">
                            Read the full explanation →
                          </Link>
                        </div>
                      )}

                      <ArticleBody article={article} />

                      {article.relatedArticles && article.relatedArticles.length > 0 && (
                        <RelatedArticles ids={article.relatedArticles} />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* ── Prev / next section ── */}
          {(() => {
            const sections = getSectionsList(partNum);
            const idx = sections.findIndex((s) => s.id === section.id);
            const prev = idx > 0 ? sections[idx - 1] : null;
            const next = idx >= 0 && idx < sections.length - 1 ? sections[idx + 1] : null;
            if (!prev && !next) return null;
            return (
              <nav className="mt-12 pt-6 border-t border-slate-200 flex justify-between gap-4 text-sm">
                {prev ? (
                  <Link href={`/part-${part.part}/${prev.slug}/`}
                        className="group max-w-[45%] text-left">
                    <span className="block text-xs text-slate-400 mb-0.5">← Previous</span>
                    <span className="text-blue-600 group-hover:text-blue-800 group-hover:underline">
                      {prev.id} {prev.title}
                    </span>
                  </Link>
                ) : <span />}
                {next ? (
                  <Link href={`/part-${part.part}/${next.slug}/`}
                        className="group max-w-[45%] text-right">
                    <span className="block text-xs text-slate-400 mb-0.5">Next →</span>
                    <span className="text-blue-600 group-hover:text-blue-800 group-hover:underline">
                      {next.id} {next.title}
                    </span>
                  </Link>
                ) : <span />}
              </nav>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
