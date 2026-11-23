// "Last updated" dates for the sitemap, so search engines recheck a guide soon
// after it changes instead of whenever they next happen to visit.
//
// Only guides get a date, because only guides have a trustworthy one: each
// guide's "reviewed" date in its front matter, which is also the "Last reviewed"
// date printed on the page and the dateModified in its structured data. All three
// must agree, or search engines stop trusting the sitemap's dates. The /guides
// index takes the newest "published" date, since it changes when a guide is added.
// Every other page is listed without a date, which is better than a guessed one.
//
// Runs inside astro.config.mjs, before Astro's content tools exist, so it reads
// the Markdown files directly. Drafts are skipped exactly as src/lib/guides.js
// skips them (they appear only in a SHOW_DRAFTS=1 build).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const frontMatter = (text) => (text.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || '';
const field = (fm, name) => (fm.match(new RegExp(`^${name}:\\s*["']?([^"'\\r\\n#]+)`, 'm')) || [])[1]?.trim();
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

/** Map of public path -> 'YYYY-MM-DD', e.g. '/guides/pch-scam' -> '2026-11-18'. */
export function sitemapDates(guidesDir = './src/content/guides') {
  const showDrafts = process.env.SHOW_DRAFTS === '1';
  const dates = new Map();
  let newestPublished = '';
  for (const file of readdirSync(guidesDir)) {
    if (!file.endsWith('.md') || file.startsWith('_')) continue;
    const fm = frontMatter(readFileSync(join(guidesDir, file), 'utf8'));
    if (field(fm, 'draft') === 'true' && !showDrafts) continue;
    const published = field(fm, 'published');
    const reviewed = field(fm, 'reviewed');
    if (isDate(reviewed)) dates.set(`/guides/${file.replace(/\.md$/, '')}`, reviewed);
    if (isDate(published) && published > newestPublished) newestPublished = published;
  }
  if (newestPublished) dates.set('/guides', newestPublished);
  return dates;
}
