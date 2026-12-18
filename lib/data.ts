// Data loading and query helpers for the Ontario Building Code
// This file runs at build time (server-side) — never in the browser.

import fs from 'fs';
import path from 'path';
import { Part, Section, Article, ArticleSearchResult, AppendixNote } from './types';
import { Explanation, Subsection } from './types';
import { sectionSlug, articleSlug } from './slugs';
export { sectionSlug, articleSlug, slugToSectionId, partNumFromSectionSlug } from './slugs';

// ── Load raw data ─────────────────────────────────────────────────────────────

// Plain-English explanations live in data/explanations/<sectionId>.json, each
// a map of article id → explanation. Files may be missing, partial or invalid
// (other processes write them); anything unparsable is skipped with a warning.
function loadExplanations(): Map<string, Explanation> {
  const out = new Map<string, Explanation>();
  const dir = path.join(process.cwd(), 'data/explanations');
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  } catch {
    return out;
  }
  const strs = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : [];
  for (const file of files) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not an object');
      for (const [id, e] of Object.entries(data as Record<string, Partial<Explanation>>)) {
        if (!e || typeof e.summary !== 'string' || !e.summary.trim()) continue;
        out.set(id, {
          summary: e.summary.trim(),
          details: typeof e.details === 'string' ? e.details.trim() : '',
          commonScenarios: strs(e.commonScenarios),
          tips: strs(e.tips),
          lastReviewed: typeof e.lastReviewed === 'string' ? e.lastReviewed : '',
        });
      }
    } catch (err) {
      console.warn(`[explanations] skipping ${file}: ${(err as Error).message}`);
    }
  }
  return out;
}

function loadAppendixNotes(): Map<string, AppendixNote[]> {
  const out = new Map<string, AppendixNote[]>();
  const filePath = path.join(process.cwd(), 'data/appendix-a-notes.json');
  try {
    if (!fs.existsSync(filePath)) return out;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as {
      articles?: Record<string, AppendixNote[]>;
    };
    if (raw?.articles && typeof raw.articles === 'object') {
      for (const [id, notes] of Object.entries(raw.articles)) {
        if (Array.isArray(notes) && notes.length > 0) out.set(id, notes);
      }
    }
  } catch (err) {
    console.warn(`[appendix-a] skipping appendix-a-notes.json: ${(err as Error).message}`);
  }
  return out;
}

function loadParts(): Part[] {
  const filePath = path.join(process.cwd(), 'data/volume1-parsed.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  const data = JSON.parse(raw);
  const parts = data.parts as Part[];
  const explanations = loadExplanations();
  const appendixNotes = loadAppendixNotes();
  for (const part of parts)
    for (const sec of part.sections)
      for (const sub of sec.subsections)
        for (const art of sub.articles ?? []) {
          const e = explanations.get(art.id);
          if (e) art.explanation = e;
          const notes = appendixNotes.get(art.id);
          if (notes) art.appendixNotes = notes;
        }
  return parts;
}

// Cached at module level — loaded once per build/server start
let _parts: Part[] | null = null;
function getParts(): Part[] {
  if (!_parts) _parts = loadParts();
  return _parts;
}

// ── Part helpers ──────────────────────────────────────────────────────────────

export interface PartSummary {
  part: string;
  partTitle: string;
  slug: string;
  sectionCount: number;
  articleCount: number;
}

export function getPartsList(): PartSummary[] {
  return getParts().map((p) => ({
    part: p.part,
    partTitle: p.partTitle,
    slug: `part-${p.part}`,
    sectionCount: p.sections.length,
    articleCount: p.sections.reduce(
      (acc, sec) =>
        acc + sec.subsections.reduce((a, sub) => a + (sub.articles?.length ?? 0), 0),
      0
    ),
  }));
}

export function getPart(partNum: string | undefined): Part | undefined {
  if (!partNum) return undefined;
  // Accept either "9" or "part-9" — Next.js App Router passes the full URL segment
  const id = partNum.replace(/^part-/, '');
  return getParts().find((p) => p.part === id);
}

// ── Section helpers ───────────────────────────────────────────────────────────

export interface SectionSummary {
  id: string;
  title: string;
  slug: string;
  articleCount: number;
  subsectionCount: number;
}

export function getSectionsList(partNum: string): SectionSummary[] {
  const part = getPart(partNum);
  if (!part) return [];
  return part.sections.map((sec) => ({
    id: sec.id,
    title: sec.title,
    slug: sectionSlug(sec.id, sec.title),
    articleCount: sec.subsections.reduce((a, sub) => a + (sub.articles?.length ?? 0), 0),
    subsectionCount: sec.subsections.length,
  }));
}

export function getSection(partNum: string, sectionId: string): Section | undefined {
  const part = getPart(partNum);
  return part?.sections.find((s) => s.id === sectionId);
}

// ── Article helpers ───────────────────────────────────────────────────────────

export function getArticle(articleId: string): Article | undefined {
  for (const part of getParts()) {
    for (const sec of part.sections) {
      for (const sub of sec.subsections) {
        const found = sub.articles.find((a) => a.id === articleId);
        if (found) return found;
      }
    }
  }
}

// ── Slug helpers ──────────────────────────────────────────────────────────────
// sectionSlug, slugToSectionId, partNumFromSectionSlug are re-exported from ./slugs

// "9.8.8.1" → "9-8-8-1"  (used as HTML anchor IDs)
export function articleAnchor(articleId: string): string {
  return articleId.replace(/\./g, '-');
}


// URL of an article's own page (only exists when it has an explanation).
export function articleUrl(partNum: string, sec: Section, article: Article): string {
  return `/part-${partNum}/${sectionSlug(sec.id, sec.title)}/${articleSlug(article.id, article.title)}/`;
}

// ── Explained articles (each gets its own page) ──────────────────────────────

export interface ArticleContext {
  article: Article;
  part: Part;
  section: Section;
  subsection: Subsection;
  sectionSlug: string;
  slug: string;
  url: string;
}

let _explained: ArticleContext[] | null = null;

// All articles that have an explanation, in document order.
export function getExplainedArticles(): ArticleContext[] {
  if (_explained) return _explained;
  const list: ArticleContext[] = [];
  for (const part of getParts())
    for (const section of part.sections)
      for (const subsection of section.subsections)
        for (const article of subsection.articles ?? []) {
          if (!article.explanation) continue;
          list.push({
            article, part, section, subsection,
            sectionSlug: sectionSlug(section.id, section.title),
            slug: articleSlug(article.id, article.title),
            url: articleUrl(part.part, section, article),
          });
        }
  _explained = list;
  return list;
}

export function getArticleContextBySlug(slug: string): ArticleContext | undefined {
  return getExplainedArticles().find((c) => c.slug === slug);
}

// Previous / next explained article within the same section.
export function getAdjacentArticles(ctx: ArticleContext): { prev?: ArticleContext; next?: ArticleContext } {
  const inSection = getExplainedArticles().filter((c) => c.section.id === ctx.section.id);
  const i = inSection.findIndex((c) => c.article.id === ctx.article.id);
  return { prev: i > 0 ? inSection[i - 1] : undefined, next: i >= 0 ? inSection[i + 1] : undefined };
}

export function sectionArticleCount(section: Section): number {
  return section.subsections.reduce((a, sub) => a + (sub.articles?.length ?? 0), 0);
}

export function sectionHasExplanations(section: Section): boolean {
  return section.subsections.some((sub) => (sub.articles ?? []).some((a) => a.explanation));
}

// ── Flat article list for search ──────────────────────────────────────────────

let _searchList: ArticleSearchResult[] | null = null;

export function getSearchList(): ArticleSearchResult[] {
  if (_searchList) return _searchList;

  const results: ArticleSearchResult[] = [];
  for (const part of getParts()) {
    for (const sec of part.sections) {
      for (const sub of sec.subsections) {
        for (const article of (sub.articles ?? [])) {
          const firstSentence = article.sentences?.[0]?.text ?? '';
          results.push({
            articleId: article.id,
            title: article.title,
            partNum: part.part,
            partTitle: part.partTitle,
            sectionId: sec.id,
            sectionTitle: sec.title,
            subsectionId: sub.id,
            subsectionTitle: sub.title,
            tags: article.tags ?? [],
            ...(article.explanation?.summary ? { summary: article.explanation.summary } : {}),
            textSnippet: firstSentence.slice(0, 200),
            url: article.explanation
              ? articleUrl(part.part, sec, article)
              : `/part-${part.part}/${sectionSlug(sec.id, sec.title)}/#${articleAnchor(article.id)}`,
          });
        }
      }
    }
  }

  _searchList = results;
  return results;
}

// ── Cross-reference resolution ────────────────────────────────────────────────
// Maps every part/section/subsection/article/table id to its page URL so that
// in-text references ("conforms to Article 9.14.4.1.") can be hyperlinked.
// Keys are bare ids ("9", "9.14", "9.14.3", "9.14.3.1") — segment count makes
// them collision-free. Tables share digits with their parent article, so they
// get a "table:" prefix and link to the containing article's anchor.

export interface RefTarget {
  url: string;
  title: string;
}

let _refMap: Map<string, RefTarget> | null = null;

function getRefMap(): Map<string, RefTarget> {
  if (_refMap) return _refMap;

  const map = new Map<string, RefTarget>();
  for (const part of getParts()) {
    map.set(part.part, { url: `/part-${part.part}/`, title: part.partTitle });
    for (const sec of part.sections) {
      const base = `/part-${part.part}/${sectionSlug(sec.id, sec.title)}/`;
      map.set(sec.id, { url: base, title: sec.title });
      for (const sub of sec.subsections) {
        map.set(sub.id, {
          url: `${base}#sub-${sub.id.replace(/\./g, '-')}`,
          title: sub.title,
        });
        for (const article of sub.articles ?? []) {
          const aUrl = article.explanation
            ? articleUrl(part.part, sec, article)
            : `${base}#${articleAnchor(article.id)}`;
          map.set(article.id, { url: aUrl, title: article.title });
          for (const table of article.tables ?? []) {
            const tableId = (table.id ?? '').replace(/^Table\s+/i, '').replace(/\.$/, '');
            if (tableId) {
              map.set(`table:${tableId}`, { url: aUrl, title: table.title || article.title });
            }
          }
        }
      }
    }
  }

  _refMap = map;
  return map;
}

// Resolve a reference id from code text to its URL, or undefined if the
// target doesn't exist in the dataset (never emit broken links).
// "9.14.3." → subsection · "Table 9.10.3.1.-A" → pass kind 'table'.
export function resolveRef(id: string, kind?: 'table'): RefTarget | undefined {
  const map = getRefMap();
  const clean = id.replace(/\.$/, '');
  if (kind === 'table') {
    return (
      map.get(`table:${clean}`) ??
      // "9.10.3.1.-A" → containing article "9.10.3.1"
      map.get(`table:${clean.replace(/\.?-[A-Z]\d*$/, '')}`) ??
      map.get(clean.replace(/\.?-[A-Z]\d*$/, ''))
    );
  }
  return map.get(clean);
}

// ── Static path generation (used by Next.js dynamic routes) ──────────────────

export function getAllPartSlugs(): string[] {
  return getParts().map((p) => p.part);
}

export function getAllSectionSlugs(): { partNum: string; sectionSlug: string }[] {
  const result: { partNum: string; sectionSlug: string }[] = [];
  for (const part of getParts()) {
    for (const sec of part.sections) {
      result.push({ partNum: part.part, sectionSlug: sectionSlug(sec.id, sec.title) });
    }
  }
  return result;
}
