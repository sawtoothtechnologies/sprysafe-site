// The three parts of the guides index, in the order a family meets them:
// before (protect), what's out there (is this real?), and after (what now?).
// Decided October 13, 2026: ~/ScamPrep/seo/guide-structure.md.
export const HUBS = [
  {
    id: 'before',
    name: 'Protecting a parent',
    blurb: 'How to help someone you love get ready for scams, in ways that respect their independence.',
  },
  {
    id: 'scams',
    name: 'Scams targeting older adults',
    blurb: 'What the common scams look like, and what to say and do when one shows up.',
  },
  {
    id: 'after',
    name: 'If it already happened',
    blurb: 'The first steps after a scam, for you or for someone you love.',
  },
];

// How scams reach people, for grouping the scams section.
export const ARRIVES = [
  // Added December 1, 2026 with the holiday scams guide: guides tied to a time of year,
  // listed first while they are in season. Covers several channels at once.
  { id: 'seasonal', name: 'In season now' },
  { id: 'calls', name: 'Phone calls' },
  { id: 'texts', name: 'Text messages' },
  // Added November 2, 2026 with hub B: where the FTC's 2025 data shows older adults lose the most in total.
  { id: 'social', name: 'Social media and online' },
  { id: 'emails', name: 'Emails and pop-ups' },
  { id: 'in-person', name: 'In person' },
];
