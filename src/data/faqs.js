// All FAQ copy lives here so it can be reused on the homepage teaser and /faq.
// Answers allow inline HTML (links).
// Copy rules (see CLAUDE.md): no em dashes, plain language, no fear or shame
// framing, and any mention of risk is followed by the thing to do about it.

import { manageSubscriptionUrl } from './checkout.js';

export const faqs = [
  {
    id: 'knows',
    q: 'Does my loved one know they’re enrolled?',
    a: `<p>Always. Personal consent is required, and we never test anyone in secret. What keeps ScamPrep effective is that they don't know <em>when</em> the next drill will come or <em>what form</em> it will take. Real scammers don't make appointments either.</p>`,
  },
  {
    id: 'upset',
    q: 'What if it upsets or embarrasses them?',
    a: `<p>Drills follow published research on how older adults learn best: private and positive, with reassurance right away. If they click, reply, or answer, they get a friendly 30-second lesson, visible only to them. If it isn't landing well, unenroll in one click.</p>`,
  },
  {
    id: 'never-fall',
    q: 'What if they never fall for a single drill?',
    a: `<p>That's great news! Their Resilience Report proves it quarter after quarter, and continued practice introduces newer tactics while giving them more chances to use what they've learned. Think of it like a smoke detector: even if you haven’t had a fire yet, you have it in case of one.</p>`,
  },
  {
    id: 'work',
    q: 'Will this actually work?',
    a: `<p>No one can promise a person will never be scammed, and you should walk away from anyone who does. What the research shows: one-time education fades within about a month, while simulated practice with immediate coaching is the approach a 2024 federal research review called promising. It's also how nearly every large company trains its employees. See <a href="/why-it-works">Why it works</a>.</p>`,
  },
  {
    id: 'bank',
    q: 'Do you access bank accounts or financial information?',
    a: `<p>Never. ScamPrep doesn't monitor money. We only need contact channels, like an email address and phone number.</p>`,
  },
  {
    id: 'app',
    q: "Is this another app they'll have to manage?",
    a: `<p>No, and that's deliberate. There is nothing to download and no password to remember. Drills and briefings arrive through the channels they already use every day, like their email inbox and cell phone. There's nothing new to check or keep charged. If they can read a text, that's all the setup there is.</p>`,
  },
  {
    id: 'kinds',
    q: 'What kinds of practice scams do you send?',
    a: `<p>Practice versions of what's actually circulating: fake bank alerts, delivery fees, surprise invoices, "grandparent in trouble" calls, tech-support calls, and new variants as they appear. Every one comes from a company that doesn't exist, and we draw on FBI and FTC reporting to keep them current. Nothing ever involves real money or real personal risk.</p>`,
  },
  {
    id: 'channels',
    q: 'Which channels do drills use?',
    a: `<p>Recipients choose when they confirm enrollment: email, text, phone calls, or any mix, and they can turn any of them off at any time. Between drills, short briefings on the newest scams arrive by email.</p>`,
  },
  {
    id: 'legal',
    q: 'Is it legal to send simulated scam texts and calls?',
    a: `<p>Yes, with proper consent. Each person gives written consent, electronically, before any practice text or call, following the consent standard in the Telephone Consumer Protection Act. It's why every enrollment starts with an email invite only they can accept, and why we treat consent as a feature rather than paperwork. The full detail is in <a href="/promise">Our promise</a>.</p>`,
  },
  {
    id: 'sharp',
    q: 'How do I introduce this to someone who is confident they can spot scams?',
    a: `<p>Optimism bias ("it won't happen to me") is common. 86% of Americans say they're confident they can recognize a scam, yet more than half of those who came across one still engage with it. Scammers fool professionals daily. Introduce ScamPrep as a chance to practice the reflex of spotting scams, rather than a concern about their judgment.</p><p>If you'd like them to learn about ScamPrep before you enroll them, share our <a href="/what-to-expect">What to expect</a> guide.</p>`,
  },
  {
    id: 'report',
    q: 'Who sees the Resilience Report?',
    a: `<p>Your loved one and the family members they choose, every quarter. It shows which drills ran, what was caught, what was missed, and what we're reinforcing next. Nobody else sees it, and nobody is monitored behind their back.</p>`,
  },
  {
    id: 'self',
    q: 'Can I enroll myself?',
    a: `<p>Yes, and many do! Protecting yourself against scams is always a smart move. You enroll yourself through the same process as a loved one, and the Resilience Report goes only to you.</p>`,
  },
  {
    id: 'cost',
    q: 'What does it cost?',
    a: `<p>$9 a month for one person, $15 for two (the Pairs plan), or $19 for up to four, billed annually. Billed monthly, they're $12, $20, and $25. Every plan carries a 60-day money-back guarantee. Financial advisors can sponsor their clients at partner pricing, starting with a founding pilot. <a href="/pricing">See pricing</a></p>`,
  },
  {
    id: 'manage',
    q: 'How do I update my card or cancel?',
    a: `<p>Go to <a href="${manageSubscriptionUrl}">Manage subscription</a> and enter the email you used to pay. Our payment processor, Stripe, emails you a secure link where you can update your card, see your receipts, or cancel. Canceling stops the next renewal, and within 60 days of your first payment you get a full refund. You can also email <a href="mailto:hello@getscamprep.com">hello@getscamprep.com</a> and we'll take care of it.</p>`,
  },
];

const byId = (id) => {
  const item = faqs.find((f) => f.id === id);
  if (!item) throw new Error(`Unknown FAQ id: ${id}`);
  return item;
};

// The subset shown on the homepage teaser, in display order. Selected by id so
// reordering or removing questions above never silently changes the homepage.
export const homeFaqs = ['knows', 'sharp', 'never-fall', 'app', 'bank'].map(byId);
