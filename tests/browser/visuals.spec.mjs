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
