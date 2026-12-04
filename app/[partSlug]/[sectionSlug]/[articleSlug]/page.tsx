import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  getExplainedArticles, getArticleContextBySlug, getAdjacentArticles, ArticleContext,
} from '@/lib/data';
import { pageMetadata, breadcrumbJsonLd, trimDescription, DISCLAIMER } from '@/lib/site';
import ArticleBody from '@/components/ArticleBody';
import RelatedArticles from '@/components/RelatedArticles';
import JsonLd from '@/components/JsonLd';

interface Props {
  params: { partSlug: string; sectionSlug: string; articleSlug: string };
}

// Only articles that have an explanation get their own page.
export async function generateStaticParams() {
  return getExplainedArticles().map((c) => ({
    partSlug: `part-${c.part.part}`,
    sectionSlug: c.sectionSlug,
    articleSlug: c.slug,
  }));
}

// partSlug/sectionSlug can be missing from params in static export (same edge
// case as the section page); the article slug alone identifies the article.
function resolve(params: Props['params']): ArticleContext | undefined {
  const ctx = getArticleContextBySlug(params.articleSlug);
  if (!ctx) return undefined;
  if (params.sectionSlug && params.sectionSlug !== ctx.sectionSlug) return undefined;
  return ctx;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ctx = resolve(params);
  if (!ctx) return {};
  const { article } = ctx;
  return pageMetadata({
    title: `${article.id} ${article.title} — Ontario Building Code 2024`,
    description: trimDescription(article.explanation!.summary, 155),
    path: ctx.url,
  });
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (!iso || isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export default function ArticlePage({ params }: Props) {
  const ctx = resolve(params);
  if (!ctx) notFound();
  const { article, part, section, subsection } = ctx;
  const ex = article.explanation!;
  const { prev, next } = getAdjacentArticles(ctx);
  const sectionUrl = `/part-${part.part}/${ctx.sectionSlug}/`;
  const partLabel = `Part ${part.part}: ${part.partTitle}`;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <JsonLd data={breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: partLabel, path: `/part-${part.part}/` },
        { name: `${section.id} ${section.title}`, path: sectionUrl },
        { name: `${article.id} ${article.title}`, path: ctx.url },
      ])} />

      <nav className="text-sm text-slate-500 mb-6 flex items-center gap-2 flex-wrap">
        <Link href="/" className="hover:text-blue-600">Home</Link>
        <span>›</span>
        <Link href={`/part-${part.part}/`} className="hover:text-blue-600">{partLabel}</Link>
        <span>›</span>
        <Link href={sectionUrl} className="hover:text-blue-600">{section.id} {section.title}</Link>
        <span>›</span>
        <span className="text-slate-800">{article.id}</span>
      </nav>

      <header className="mb-6">
        <p className="text-sm text-slate-400 mb-1">
          Subsection {subsection.id} {subsection.title}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          {article.id} {article.title}
        </h1>
      </header>

      <section className="rounded-lg border border-blue-100 bg-blue-50/60 p-5 sm:p-6 mb-8">
        <h2 className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">In plain English</h2>
        <p className="text-slate-800 leading-relaxed font-medium">{ex.summary}</p>
        {ex.details && <p className="mt-3 text-slate-700 leading-relaxed">{ex.details}</p>}

        {ex.commonScenarios.length > 0 && (
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1.5">When this applies</h3>
            <ul className="list-disc ml-5 space-y-1 text-sm text-slate-700 leading-relaxed">
              {ex.commonScenarios.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
        )}

        {ex.tips.length > 0 && (
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1.5">Tips</h3>
            <ul className="list-disc ml-5 space-y-1 text-sm text-slate-700 leading-relaxed">
              {ex.tips.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </div>
        )}

        <p className="mt-5 pt-3 border-t border-blue-100 text-xs text-slate-500 leading-relaxed">
          {DISCLAIMER}
          {ex.lastReviewed && <> Last reviewed: {formatDate(ex.lastReviewed)}.</>}
        </p>
      </section>

      <section className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Official code text</h2>
        <ArticleBody article={article} />
        {article.relatedArticles && article.relatedArticles.length > 0 && (
          <RelatedArticles ids={article.relatedArticles} />
        )}
      </section>

      {(prev || next) && (
        <nav className="mt-10 pt-6 border-t border-slate-200 flex justify-between gap-4 text-sm">
          {prev ? (
            <Link href={prev.url} className="group max-w-[45%] text-left">
              <span className="block text-xs text-slate-400 mb-0.5">← Previous</span>
              <span className="text-blue-600 group-hover:text-blue-800 group-hover:underline">
                {prev.article.id} {prev.article.title}
              </span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={next.url} className="group max-w-[45%] text-right">
              <span className="block text-xs text-slate-400 mb-0.5">Next →</span>
              <span className="text-blue-600 group-hover:text-blue-800 group-hover:underline">
                {next.article.id} {next.article.title}
              </span>
            </Link>
          ) : <span />}
        </nav>
      )}

      <p className="mt-8 text-sm">
        <Link href={`${sectionUrl}#${article.id.replace(/\./g, '-')}`} className="text-blue-600 hover:text-blue-800 hover:underline">
          ← View the full Section {section.id} {section.title}
        </Link>
      </p>
    </div>
  );
}
