import type { Metadata } from 'next';

export const SITE_URL = 'https://www.buildcodes.ca';
export const SITE_NAME = 'BuildCodes.ca';

export const DISCLAIMER =
  'This is a simplified explanation for general information only. Always verify requirements with your local building department and consult the official Ontario Building Code.';

const MAX_TITLE = 65;

// Absolute URL with trailing slash from a site path like "/part-9/".
export function absoluteUrl(p: string): string {
  const withSlash = p.endsWith('/') ? p : `${p}/`;
  return `${SITE_URL}${withSlash.startsWith('/') ? '' : '/'}${withSlash}`;
}

// Trim to ~max chars on a word boundary, adding an ellipsis when cut.
export function trimDescription(text: string, max = 155): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > 40 ? cut.slice(0, sp) : cut).replace(/[\s,;:—-]+$/, '')}…`;
}

// Append " | BuildCodes.ca" only when the title stays short enough.
export function withBrand(title: string): string {
  const branded = `${title} | ${SITE_NAME}`;
  return branded.length <= MAX_TITLE ? branded : title;
}

// Builds metadata where canonical, og:url, og:title and og:description all
// match the page. `title` is used verbatim (title.absolute).
export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}): Metadata {
  const url = absoluteUrl(opts.path);
  const title = withBrand(opts.title);
  return {
    title: { absolute: title },
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title,
      description: opts.description,
      url,
    },
    ...(opts.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}
