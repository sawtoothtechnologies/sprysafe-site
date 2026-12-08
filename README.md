# ScamPrep marketing site

> Current guidance, October 5, 2026: read `AGENTS.md` and `SITE-OPS.md` first. Business
> facts and voice come from the original files in `~/ScamPrep`; visual details come
> from `brand/TOKENS.md`. Older pricing, setup, and launch notes later in this README
> need checking against those sources before use.

Built with [Astro](https://astro.build) — a static site, no database, no server. Live at
**https://getscamprep.com** (sprysafe.com 301-redirects here).

> **Naming, as of August 2026:** the product is **ScamPrep** and the domain is
> **getscamprep.com**. The GitHub repo, Cloudflare Pages project, and local folder are still
> named `sprysafe-site` — that's deliberate (renaming them buys nothing and risks breaking the
> deploy hook). Keep sprysafe.com registered: it serves the 301s and still receives email.

## How the site runs

- **Code lives here:** `~/Documents/sprysafe-site` — this folder IS the git repository.
  `node_modules/`, `dist/` and `.astro/` are build output and are git-ignored; after a fresh
  clone or pull, run `npm ci` once to reinstall packages.
- **GitHub:** https://github.com/sawtoothtechnologies/sprysafe-site (private). The off-site
  backup of the source. Pushing never changes the live site.
- **Hosting/deploy:** Cloudflare Pages project `sprysafe-site`. Published by a Wrangler upload
  from the Mac through `npm run ship`. The project is still linked to GitHub, with automatic
  production and preview deployments turned off (December 8, 2026).
- **Auth:** the GitHub personal access token is saved in the macOS keychain
  (`credential.helper osxkeychain`) — pushes won't prompt for credentials.

## How to update the live site

Publishing is `npm run ship` from Bryce's Mac, never a push (decided November 18, 2026, and
reconfirmed December 8, 2026). The full steps are in `SITE-OPS.md` ("Edit, preview, build,
then publish"). In short:

1. **Edit on `main`** (or a branch merged into `main` locally), and commit with a plain-English message.
2. **Publish:** `npm run ship`. It runs a clean build and the quick checks, stops if one fails,
   uploads with Wrangler, then checks the live site.
3. **Back up:** `git push`. This only saves the source to GitHub. It does not change the site.

The Cloudflare project is still linked to GitHub, but automatic production and preview
deployments are turned off (Workers & Pages → sprysafe-site → Settings → Builds → Branch
control), so no push ever publishes. To see how a deploy happened, open Workers & Pages →
sprysafe-site → Deployments: "Direct upload" means Wrangler. If one ever shows GitHub as the
source, a push published, and the branch control setting needs checking.

If the live site looks unchanged afterward, hard-refresh (Cmd+Shift+R). It's usually browser
cache.

**Never commit** contact lists, drill content (mock scam emails, drill landing pages, send
lists), or secrets. The public practice reveal page (`src/pages/practice/`) is fine: it
collects nothing and says plainly it was practice.

**Undo a bad deploy:** Workers & Pages → sprysafe-site → Deployments → the previous production
deployment → Rollback. It takes effect instantly; then fix or revert the commit on `main` and publish again with `npm run ship`.

**Quick local preview** while editing: `npm run dev` → http://localhost:4321 (updates as you
save; nothing is published).

## Design system

**Signal Amber v1.1 with the Open Ring**, adopted October 5, 2026. Warm near-black ink,
signal amber, Manrope. Ink surfaces are the hero, footer, and table headers; the report
section is honey; the closing band is amber. Selected states are lit. Labels are
sentence case. The Open Ring replaces the radar dial, and one warm light behind the
hero's example drill replaces the sweep. Decorative motion plays once, then holds still.

- Full visual specification: `brand/TOKENS.md`.
- Implementation: `src/styles/global.css` and the relevant pages and components.
- Logo assets: `brand/logo-*.svg` and `brand/lockup-*.svg`; favicon and share images: `public/`.
  The share image is made from `brand/share-image/share-image.html`; see the README there.
  Each page sets `title` (tab and Google, Title Case, ends in "| ScamPrep") and `shareTitle` (link
  previews, no brand name, never the tagline).
- Portable brief: `~/ScamPrep/brand/visual-brand.md`.
- Refresh status and remaining work: `~/ScamPrep/00_CONTEXT.md` and its linked dated
  brand record. Design adoption, branch implementation, and publication are separate.
- `brand/lamplight-exploration/` is an archived direction that was not adopted.
  The historical branch name `lamplight-reskin` does not change the chosen brand.

## Copy and naming conventions

Read `~/ScamPrep/voice.md` for copy and `~/ScamPrep/00_CONTEXT.md` for current business
facts. These originals take precedence over older examples in this repo.

- The product is **ScamPrep**. The legacy repo and infrastructure names stay as they are.
- The **Resilience Report** comes every three months from each person's signup date.
  The internal component filename remains `ReportCard.astro`.
- The tagline is **"Scams keep changing. Practice keeps up."**
- As of October 5, the consumer CTA is **"Get early access."** The product and checkout
  are not built. Do not imply a working trial signup or paying customers.
- Explain personal consent: "You invite, they opt in." Label simulated artifacts
  "Illustrative report" or "Simulated."
- Use sentence case and plain, warm language. No em dashes, fear, shame, or invented
  social proof. Follow the original voice file for the full rules.

## Pricing — one source of truth

Three plans, all with a 14-day free trial and a 60-day money-back guarantee:

| Plan | Annual (shown as) | Monthly |
| --- | --- | --- |
| Individual — one person | $108/yr ($9/mo) | $12/mo |
| Couples & pairs — up to two | $180/yr ($15/mo) | $20/mo |
| Family — up to four | $228/yr ($19/mo) | $25/mo |

Organizations: $4–8/person/mo depending on volume.

These numbers appear in `src/pages/pricing.astro`, `src/data/checkout.js`, and
`STRIPE-SETUP.md`. **Change all four places together** (this README included).

## Before charging real customers — remaining checklist

- [ ] **Waitlist form:** replace `YOUR_FORM_ID` in `src/pages/early-access.astro` with a real
      Formspree (or Tally) endpoint — submissions don't arrive until this is done.
- [ ] **Stripe payment links:** paste the six URLs into `src/data/checkout.js` (see
      `STRIPE-SETUP.md`). Until then, "Start free trial" falls back to `/early-access`.
- [ ] **Booking link:** "Book a 20-minute call" buttons open a pre-filled email; swap the
      `mailto:hello@` hrefs for a Cal.com/Calendly link when available.
- [ ] **Privacy & Terms:** `src/pages/privacy.astro` and `terms.astro` are labeled DRAFT —
      have an attorney review.
- [ ] **Analytics:** paste a Plausible/Fathom script tag into `src/layouts/Base.astro` `<head>`.
      Without it there is no way to tell whether the rebrand moved conversion.
- [x] **Sitemap + robots.txt:** `@astrojs/sitemap` generates `/sitemap-index.xml` on build; `public/robots.txt` points to it. Submit it in Google Search Console.

## The old domain (sprysafe.com)

Moved August 2026. sprysafe.com stays registered and active in Cloudflare for two jobs:
a zone-level 301 redirect rule (`https://*sprysafe.com/* → https://getscamprep.com/$2`) and
MX records so hello@sprysafe.com keeps receiving. Don't delete the zone or let the domain
lapse — for a fraud-prevention brand, a lapsed old domain is a phishing gift.

## Editing map

- **Copy lives in the pages:** `src/pages/*.astro` — plain HTML; edit and push.
- **FAQ answers:** all in one file, `src/data/faqs.js` (`homeFaqs` picks the homepage subset).
- **Colors & fonts:** design tokens at the top of `src/styles/global.css`; rules in `brand/TOKENS.md`.
- **Sample Resilience Report:** `src/components/ReportCard.astro` — real HTML/CSS so it can
  become the actual product template later. Takes `variant="full|trimmed"` and `tone="dark|light"`.
- **Header/footer/nav/SEO:** `src/layouts/Base.astro` (also sets OG/Twitter tags and canonical).
- **Interactive bits on the homepage** (stat count-up, motif animations, how-it-works tiles) and
  the pricing toggle are small vanilla-JS `<script>` blocks at the bottom of `index.astro` /
  `pricing.astro` — all progressively enhanced (the site works with JS off, and all motion
  respects `prefers-reduced-motion`).

## Structure

```
brand/                          design system source of truth
├── TOKENS.md                   colors, type, motifs, usage rules, known deviations
├── logo-ink.svg                Open Ring mark for light backgrounds
├── logo-on-dark.svg            Open Ring mark for ink backgrounds
├── lockup-ink.svg              mark + wordmark, light backgrounds
└── lockup-on-dark.svg          mark + wordmark, ink backgrounds
public/                         favicon.svg · apple-touch-icon.png · og.png
src/
├── layouts/Base.astro          header, footer, SEO, fonts
├── components/
│   ├── ReportCard.astro        sample Resilience Report (the hero artifact)
│   ├── PhoneDemo.astro         animated drill walkthrough
│   ├── CtaBand.astro           reusable bottom call-to-action
│   ├── OrgPricing.astro        organization pricing slider
│   └── Faq.astro               accordion renderer
├── data/faqs.js                all FAQ copy
├── data/checkout.js            Stripe payment links
├── styles/global.css           the whole design system
└── pages/                      one file per page; 404.astro is the not-found page
    └── solutions/index.astro   /solutions (old audience pages 301 here via public/_redirects)
```
