// Participant briefings, published as unlisted web pages at /briefing/<slug>.
// Buyer updates, participant emails, and Resilience Reports link to them.
//
// Rules (Bryce, December 9, 2026):
// - Publish a briefing here only after it has gone out by email.
// - Briefings only. Drill reveal pages never go here, and nothing that would
//   spoil a future drill: no invented sender names, no per-person details or
//   results, no "[First name]" lines. The lesson stays.
// - Kept out of search: every page is noindex and filtered from the sitemap
//   (astro.config.mjs), and no page on the site links to them.
// - Slugs are short and readable. Evergreen briefings use the topic
//   (cloned-voice); seasonal ones add the year (holiday-scams-2026), since next
//   year's will differ.
// The email versions live in ~/ScamPrep/product/briefings/.

export const briefings = [
  {
    slug: 'cloned-voice',
    title: 'Briefing: A Familiar Voice Is No Longer Proof | ScamPrep',
    shareTitle: 'ScamPrep briefing: a familiar voice is no longer proof',
    description:
      'Scammers copy a familiar voice or face to get past your guard. How to take an emergency seriously and still check who is calling.',
    sent: 'November 2026',
    headline: 'Scammers copy a familiar voice or face to get past your guard',
    rule: {
      label: 'The rule: check it yourself',
      text: 'You can take an emergency seriously and still check who’s calling.',
      say: '“I want to help. I’m going to call you back on the number I have.”',
      then: '...then hang up',
    },
    body: [
      'When you hear or see someone you love in distress, the situation feels urgent, and it feels wrong to question it. But a real emergency will still be there after you call back.',
      'If the caller pushes you to stay on the line, treat that pressure as the warning sign that your loved one isn’t really in trouble.',
    ],
    wild: [
      'In July 2025, Christine, a Philadelphia grandmother, got a call from someone who sounded like her granddaughter. The caller was crying and said she’d been in a car accident. A man claiming to be her lawyer got on the phone and asked for money to get her out of jail.',
      'He kept Christine on the line until a courier arrived. She handed over about $6,000 in cash and received a receipt. Minutes later, her grandson came over: her granddaughter was safe at work.',
      'Her family believes scammers used AI to copy her granddaughter’s voice. They reported it to police. A month later, no one had been arrested.',
    ],
    sources: [
      { label: 'NBC10 Philadelphia', href: 'https://www.nbcphiladelphia.com/investigators/consumer/philadelphia-grandparent-scam-ai-theft-impersonation-elder-fraud/4254278/' },
    ],
  },
  {
    slug: 'holiday-scams-2026',
    title: 'Briefing: Three Scams That Use the Holidays | ScamPrep',
    shareTitle: 'ScamPrep briefing: three scams that use the holidays against you',
    description:
      'A surprise package with a QR code, a drained gift card, and a fake message from your hotel: three holiday scams and what to do about each.',
    sent: 'December 2026',
    headline: '’Tis the season of joy, and of holiday scams',
    rule: {
      label: 'The rule: check it yourself',
      text: 'Something real in front of you isn’t proof it’s legitimate. Take a beat before you respond, pay, or scan.',
    },
    itemsLabel: 'Three scams of the season',
    items: [
      {
        icon: '/email/briefing-package.png',
        iconAlt: 'Package',
        title: 'A surprise package at your door contains a QR code that steals your information',
        hook: 'it’s a real box with your name on it and something cheap inside, and a note says to scan the code to see who sent it.',
        catch: 'the QR code can open a site built to take your personal information.',
        todo: 'don’t scan a QR code from someone you don’t know. You don’t have to pay for the item or send it back.',
      },
      {
        icon: '/email/briefing-gift-card.png',
        iconAlt: 'Gift card',
        title: 'A gift card off the rack is drained as soon as you load it',
        hook: 'you buy a real gift card off the rack from a reputable store and get a receipt.',
        catch: 'thieves copy the number and PIN, reseal the card so it looks untouched, and put it back on the rack. They take the money as soon as it’s loaded, and a gift often isn’t checked until it’s opened.',
        todo: 'before you pay, check the back for scratches or a loose or missing sticker. If anything looks off, buy from another store.',
      },
      {
        icon: '/email/briefing-hotel.png',
        iconAlt: 'Suitcase',
        title: 'A message from “your hotel” says payment for your upcoming stay didn’t go through',
        hook: 'it has your name, your hotel, and your real dates.',
        catch: 'criminals are increasingly breaking into hotel booking systems to get these details (researchers have found affected accommodations in 50 countries). The link to pay again goes to scammers, not your hotel.',
        todo: 'call the hotel on a number you look up yourself, and ask about your reservation’s status.',
      },
    ],
    more: { text: 'More of this season’s scams', href: '/guides/holiday-scams' },
    sources: [
      { label: 'FTC on surprise packages', href: 'https://consumer.ftc.gov/consumer-alerts/2026/08/unexpected-package-you-got-could-be-brushing-scam' },
      { label: 'FTC on gift cards', href: 'https://consumer.ftc.gov/consumer-alerts/2024/12/check-out-gift-cards-you-buy-them' },
      { label: 'NBC 5 Dallas-Fort Worth', href: 'https://www.nbcdfw.com/news/nbc-5-responds/gift-card-balance-stolen/3547004/' },
      { label: 'Gen Digital research', href: 'https://www.gendigital.com/blog/insights/research/reservation-hijack-scams-target-travelers' },
      { label: 'AARP', href: 'https://www.aarp.org/money/scams-fraud/holiday/' },
    ],
  },
];
