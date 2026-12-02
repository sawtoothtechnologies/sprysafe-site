// Press coverage, in one place. The badge on the homepage and the advisor page,
// the quote on the About page, and the structured data (schema) all read from
// here, so a corrected link or a new logo file only changes this file.
//
// Quotes are word for word from the article.

export const wapo = {
  outlet: 'The Washington Post',
  outletUrl: 'https://www.washingtonpost.com',
  headline: '4 ways to scam-proof your elderly parents’ finances',
  url: 'https://www.washingtonpost.com/business/2026/12/01/4-ways-scam-proof-your-elderly-parents-finances/',
  datePublished: '2026-12-01',
  author: 'Christy Bieber',
  // The Post's logo: black on a transparent background, in public/press/.
  // CSS turns it white on the dark hero. Width and height are the file's own.
  logo: '/press/washington-post.svg',
  logoWidth: 3833,
  logoHeight: 588,
  quote:
    'Approaching your parents as a partner and treating them with compassion and dignity often goes much further than making them feel like a liability to be managed or overseen in these conversations.',
  // Set in bold and kept on one line on the About page. Must appear in the quote.
  quoteHighlight: 'compassion and dignity',
};

// The article as structured data. Base.astro attaches it to ScamPrep and
// about.astro attaches it to Bryce, both through "subjectOf". orgId and
// founderId are the @id values those two schemas use.
export const wapoSchema = (orgId, founderId) => ({
  '@type': 'NewsArticle',
  '@id': wapo.url,
  headline: wapo.headline,
  url: wapo.url,
  datePublished: wapo.datePublished,
  author: { '@type': 'Person', name: wapo.author },
  publisher: { '@type': 'NewsMediaOrganization', name: wapo.outlet, url: wapo.outletUrl },
  mentions: [{ '@id': orgId }, { '@id': founderId }],
});
