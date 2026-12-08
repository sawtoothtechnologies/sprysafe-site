// The three moving visuals and the "Ask ChatGPT about ScamPrep" link.
//
// The defenses graphic (/why-it-works), the loss clock (the older-adults guide), and
// the twinkling string of lights (the holiday scams guide, added December 1, 2026)
// are the approved exceptions to "nothing loops" (brand/TOKENS.md, Motion).
// All move by script, not by CSS animation, so the checks in motion.spec.mjs
// cannot see them. These tests do: each visual must move when motion is allowed
// and hold still, already finished, for visitors who ask for reduced motion.
import { test, expect } from '../fixtures.mjs';

const GRAPHIC_PAGE = '/why-it-works';
const CLOCK_PAGE = '/guides/scams-targeting-older-adults';

// The drawing on screen (wide on desktop, compact on phones) and where its dots are.
const readGraphic = (page) => page.evaluate(() => {
  const shown = [...document.querySelectorAll('[data-dg-stage]')].filter((s) => s.offsetParent !== null);
  const stage = shown[0];
  if (!stage) return { shown: 0 };
  const box = stage.getBoundingClientRect();
  const message = stage.querySelector('[data-dg-message]');
  const m = message.getBoundingClientRect();
  return {
    shown: shown.length,
    dots: [...stage.querySelectorAll('[data-dg-gray], [data-dg-amber]')].map((d) => `${d.style.left},${d.style.top}`).join('|'),
    messageName: stage.querySelector('[data-dg-message-name]').textContent.trim(),
    messageOpacity: Number(message.style.opacity),
    // The "Blocked: ..." line must stay inside the page, whichever scam it names.
    messageInsidePage: m.left >= 0 && m.right <= document.documentElement.clientWidth + 1,
    stageWidth: Math.round(box.width),
  };
});

test.describe('defenses graphic', () => {
  test('one drawing shows, and its dots move when motion is allowed', async ({ page }) => {
    await page.goto(GRAPHIC_PAGE);
    await page.locator('[data-defenses-graphic]').scrollIntoViewIfNeeded();
    const before = await readGraphic(page);
    expect(before.shown, 'exactly one of the two drawings should be visible').toBe(1);
    expect(before.stageWidth).toBeGreaterThan(200);
    await page.waitForTimeout(1500);
    const after = await readGraphic(page);
    expect(after.dots, 'the dots never moved').not.toBe(before.dots);
    expect(after.messageInsidePage, '"Blocked: ..." sticks out of the page').toBe(true);
  });

  test('reduced motion: the drawing holds still with a blocked scam showing', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(GRAPHIC_PAGE);
    await page.locator('[data-defenses-graphic]').scrollIntoViewIfNeeded();
    const before = await readGraphic(page);
    expect(before.shown).toBe(1);
    expect(before.messageName, 'the still picture should name a blocked scam').not.toBe('');
    expect(before.messageOpacity, 'the "Blocked: ..." line should be fully showing').toBeGreaterThan(0.99);
    await page.waitForTimeout(1500);
    const after = await readGraphic(page);
    expect(after.dots, 'the dots move despite reduced motion').toBe(before.dots);
    expect(after.messageName).toBe(before.messageName);
  });
});

test.describe('holiday lights', () => {
  const LIGHTS_PAGE = '/guides/holiday-scams';
  const bright = (page) => page.evaluate(() => [...document.querySelectorAll('[data-garland-twinkle] span')].map((s) => s.classList.contains('is-bright')).join(','));

  test('the string of lights shows, and twinkles when motion is allowed', async ({ page }) => {
    await page.goto(LIGHTS_PAGE);
    // The still string is a background on the article, so it is there without any script.
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.guide')).backgroundImage)).toContain('data:image/svg+xml');
    await expect(page.locator('[data-garland-twinkle] span')).toHaveCount(3);
    const seen = new Set([await bright(page)]);
    for (let i = 0; i < 12 && seen.size < 2; i++) { await page.waitForTimeout(500); seen.add(await bright(page)); }
    expect(seen.size, 'no group of bulbs changed in six seconds').toBeGreaterThan(1);
    // It sits in the article's top padding and never covers the text or takes a tap.
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('[data-garland-twinkle]')).pointerEvents)).toBe('none');
  });

  test('reduced motion keeps the still string and adds no twinkle', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(LIGHTS_PAGE);
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.guide')).backgroundImage)).toContain('data:image/svg+xml');
    await expect(page.locator('[data-garland-twinkle]')).toHaveCount(0);
  });

  test('every gift tag turns over and back', async ({ page }) => {
    await page.goto(LIGHTS_PAGE);
    const tags = page.locator('[data-tag]');
    await expect(tags).toHaveCount(7);
    const first = tags.first();
    await first.locator('.tag__front [data-tag-turn]').click();
    await expect(first).toHaveClass(/is-turned/);
    await expect(first.locator('.tag__front [data-tag-turn]')).toHaveAttribute('aria-expanded', 'true');
    await first.locator('.tag__back [data-tag-turn]').click();
    await expect(first).not.toHaveClass(/is-turned/);
  });
});

test.describe('loss clock', () => {
  const amount = async (clock) => Number((await clock.locator('[data-loss-clock-amount]').textContent()).replace(/[^\d]/g, ''));

  test('counts up from when the page opened, at the FTC pace', async ({ page }) => {
    await page.goto(CLOCK_PAGE);
    const clock = page.locator('[data-loss-clock]');
    await clock.scrollIntoViewIfNeeded();
    await expect(clock.locator('[data-loss-clock-label]')).toHaveText('Since you opened this page');
    // The pace: about $3 billion reported lost by people 60 and over in 2025, spread over the year.
    const perSecond = Number(await clock.getAttribute('data-per-second'));
    expect(Math.abs(perSecond - 3e9 / (365 * 24 * 3600)), 'data-per-second is not $3 billion a year').toBeLessThan(0.01);
    const first = await amount(clock);
    await page.waitForTimeout(2300);
    const second = await amount(clock);
    expect(second, 'the amount never went up').toBeGreaterThan(first);
    const secondsOpen = await page.evaluate(() => performance.now() / 1000);
    expect(second, 'the amount is ahead of the time the page has been open').toBeLessThanOrEqual(Math.round((secondsOpen + 1) * perSecond));
    await expect(clock.locator('figcaption')).toContainText('Not a live count');
  });

  test('reduced motion: the per-minute figure stays put', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(CLOCK_PAGE);
    const clock = page.locator('[data-loss-clock]');
    await clock.scrollIntoViewIfNeeded();
    await expect(clock.locator('[data-loss-clock-label]')).toHaveText('Every minute, on average');
    const perSecond = Number(await clock.getAttribute('data-per-second'));
    const perMinute = Math.round((perSecond * 60) / 100) * 100;
    expect(await amount(clock), 'the still figure should be one minute at the same pace').toBe(perMinute);
    await page.waitForTimeout(1500);
    expect(await amount(clock), 'the figure changes despite reduced motion').toBe(perMinute);
  });
});

test.describe('Ask ChatGPT link', () => {
  for (const [path, where] of [['/faq', 'faq'], ['/pricing', 'pricing']]) {
    test(`${path}: fills in the question for the visitor and never sends it`, async ({ page }) => {
      await page.goto(path);
      const link = page.locator(`[data-ask-ai="${where}"]`);
      await expect(link).toBeVisible();
      await expect(link).toContainText('Ask ChatGPT about ScamPrep');
      const href = new URL(await link.getAttribute('href'));
      expect(href.origin + href.pathname).toBe('https://chatgpt.com/');
      // ?prompt= fills the box in for the visitor to read and send. ?q= would send it
      // at once, which Bryce decided against (November 23, 2026).
      expect([...href.searchParams.keys()]).toEqual(['prompt']);
      const question = href.searchParams.get('prompt');
      expect(question).toContain('getscamprep.com');
      for (const page_ of ['/how-it-works', '/why-it-works', '/pricing', '/faq', '/promise', '/what-to-expect']) expect(question, `the question should name ${page_}`).toContain(page_);
      await expect(link).toHaveAttribute('target', '_blank');
      expect(await link.getAttribute('rel')).toContain('noopener');
      const box = await link.boundingBox();
      expect(box.x >= 0 && box.x + box.width <= page.viewportSize().width + 1, 'the link sticks out of the page').toBe(true);
    });
  }
});

// Three-column guide tables that open with a short label column (December 7, 2026):
// "What a fake IRS call sounds like" (IRS guide) and real PCH versus a scam (PCH guide).
// Below 720px, each row's label sits in a band across the table with the other two
// cells side by side under it, because three columns on a phone left only a word or
// two per line. From 720px wide both have three columns, and the IRS table's first
// column is the narrowest. Set with the "table-detail" and "table-stack" wrappers in
// the guide's Markdown (styles in src/layouts/Guide.astro).
test.describe('label-column tables (IRS and PCH guides)', () => {
  const TABLES = [
    { path: '/guides/irs-scam-calls', wrapper: '.table-detail', headings: ['The call', 'What you hear'] },
    { path: '/guides/pch-scam', wrapper: '.table-stack', headings: ['What to check', 'The real PCH'] },
  ];
  const readTable = (page, wrapper) => page.evaluate((sel) => {
    const table = document.querySelector(sel + ' table');
    const box = (el) => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), bottom: Math.round(r.bottom) }; };
    return {
      table: box(table),
      headings: [...table.querySelectorAll('thead th')].map((th) => ({ text: th.textContent.trim(), ...box(th) })),
      rows: [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map(box)),
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    };
  }, wrapper);

  for (const { path, wrapper, headings } of TABLES) {
    test(`${path}, narrow screens: each label spans the table, with two columns of text under it`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      const t = await readTable(page, wrapper);
      expect(t.rows.length).toBeGreaterThan(3);
      expect(t.headings.map((h) => h.text).slice(0, 2), 'all three headings stay in the page').toEqual(headings);
      expect(t.headings).toHaveLength(3);
      expect(t.headings[0].width, 'the first heading is hidden from view on narrow screens').toBeLessThanOrEqual(1);
      for (const [label, second, third] of t.rows) {
        expect(label.width, 'the label runs the full width of the table').toBeGreaterThanOrEqual(t.table.width - 4);
        expect(second.top, 'the text sits under its label').toBeGreaterThanOrEqual(label.bottom - 1);
        expect(third.top, 'the two text cells sit side by side').toBe(second.top);
        expect(third.left, 'the third cell is to the right of the second').toBeGreaterThan(second.left);
      }
      expect(t.sideways, 'the page scrolls sideways').toBe(false);
    });

    test(`${path}, wide screens: three columns side by side`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(path);
      const t = await readTable(page, wrapper);
      for (const [label, second, third] of t.rows) {
        expect(second.top).toBe(label.top);
        expect(third.top).toBe(label.top);
        // Only the IRS table narrows its first column; the PCH table keeps the standard widths.
        if (wrapper === '.table-detail') {
          expect(label.width, 'the label column is the narrowest').toBeLessThan(third.width);
          expect(third.width, 'the middle column is the widest').toBeLessThan(second.width);
        }
      }
      expect(t.sideways, 'the page scrolls sideways').toBe(false);
    });
  }
});
