// Question-and-answer structured data (schema.org FAQPage) for a page that shows
// an FAQ list. It tells search engines and AI assistants exactly which question
// each answer belongs to. Built from the same items the page renders, so the
// markup cannot drift from what visitors see.
//
// Google's rule: mark up each question on ONE page only. The homepage teaser
// repeats questions from /faq, so the homepage carries no FAQ markup; /faq does.
// /pricing and /solutions have their own questions, so each marks up its own.
// tests/static-checks.mjs warns if a question is ever marked up on two pages.

// The few HTML character codes used in FAQ answers, as the characters they stand
// for. An unknown code throws, so a new one is added here instead of reaching
// search engines as "&something;".
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ldquo: '\u201c', rdquo: '\u201d', lsquo: '\u2018', rsquo: '\u2019' };
const decode = (text) =>
  text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === '#') return String.fromCodePoint(/^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1)));
    if (!(code in ENTITIES)) throw new Error(`faq-schema.js: add ${whole} to ENTITIES`);
    return ENTITIES[code];
  });

// FAQ answers allow inline HTML; schema.org wants plain text. Paragraph breaks
// become spaces, inline tags are dropped without adding whitespace.
export const plainText = (html) =>
  decode(html.replace(/<\/(p|li|ul|ol)>/g, ' ').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();

/** items: [{ q, a }] as passed to components/Faq.astro. */
export const faqSchema = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: plainText(item.a) },
  })),
});
