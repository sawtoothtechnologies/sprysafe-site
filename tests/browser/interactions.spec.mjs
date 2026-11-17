// Everything a visitor can click, tap, type or drag.
import { test, expect, warnIf } from '../fixtures.mjs';
// The six Stripe Payment Links. The plan buttons must point at exactly these, so a
// slot left empty or a mixed-up toggle shows up here before it reaches a buyer.
import { checkoutLinks } from '../../src/data/checkout.js';

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------
test.describe('mobile menu', () => {
  test.skip(({ isMobile }) => !isMobile);

  test('opens, every link works, and closes', async ({ page }) => {
    await page.goto('/');
    const toggle = page.locator('.menu-toggle');
    const nav = page.locator('#site-nav');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(nav).toBeVisible();
    for (const name of ['How it works', 'For financial advisors', 'About', 'See plans']) {
      await expect(nav.getByRole('link', { name })).toBeVisible();
    }
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toBeHidden();

    await toggle.click();
    await nav.getByRole('link', { name: 'See plans' }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.locator('#site-nav')).toBeHidden();
  });

  test('Escape closes the open menu and returns focus to the button', async ({ page }) => {
    await page.goto('/');
    await page.locator('.menu-toggle').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#site-nav'), 'menu stays open after Escape').toBeHidden();
    await expect(page.locator('.menu-toggle')).toBeFocused();
  });

  test('tapping outside the open menu closes it', async ({ page }) => {
    await page.goto('/pricing');
    await page.locator('.menu-toggle').click();
    // Tap a spot that is really empty: below the header and menu, and not on a link,
    // button or form control. (A fixed spot near the bottom can land on a pricing
    // button, depending on the screen and fonts, and navigate away instead.)
    const spot = await page.evaluate(() => {
      const top = document.querySelector('.site-header').getBoundingClientRect().bottom;
      const busy = 'a, button, input, select, textarea, label, summary, [role="button"], [tabindex], .site-header';
      for (let y = innerHeight - 12; y > top + 8; y -= 16) {
        for (let x = 12; x < innerWidth - 12; x += 24) {
          const el = document.elementFromPoint(x, y);
          if (el && !el.closest(busy)) return { x, y };
        }
      }
      return null;
    });
    expect(spot, 'no empty spot found to tap below the open menu').not.toBeNull();
    await page.mouse.click(spot.x, spot.y);
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.locator('#site-nav'), 'menu stays open over the page after tapping elsewhere').toBeHidden();
  });

  test('open menu stays usable after scrolling (sticky header)', async ({ page }) => {
    await page.goto('/');
    // Scroll by script: mobile WebKit has no mouse wheel.
    await page.evaluate(() => window.scrollTo(0, 1500));
    await page.waitForTimeout(300);
    await page.locator('.menu-toggle').click();
    await expect(page.locator('#site-nav').getByRole('link', { name: 'About' })).toBeInViewport();
  });
});

test('desktop nav links all reach their pages', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto('/');
  for (const [name, url] of [['How it works', '/how-it-works'], ['For financial advisors', '/solutions'], ['About', '/about'], ['See plans', '/pricing']]) {
    await page.locator('#site-nav').getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(url + '$'));
    await expect(page.locator('h1')).toBeVisible();
  }
});

// ---------------------------------------------------------------------------
// Pricing
// ---------------------------------------------------------------------------
test.describe('pricing', () => {
  const read = (page) => page.$$eval('.price-card', (cards) => cards.map((c) => ({
    plan: c.querySelector('h2').textContent.trim(),
    price: c.querySelector('.price-card__num').textContent.trim(),
    billing: c.querySelector('.price-card__billing').textContent.trim(),
    href: c.querySelector('[data-checkout]').getAttribute('href'),
  })));

  test('annual is the default and shows the right prices', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.getByRole('button', { name: 'Annual' })).toHaveAttribute('aria-pressed', 'true');
    expect(await read(page)).toEqual([
      { plan: 'Individual', price: '$9', billing: '$108 / year, billed annually', href: checkoutLinks.individual.annual },
      { plan: 'Pairs', price: '$15', billing: '$180 / year, billed annually', href: checkoutLinks.couples.annual },
      { plan: 'Family', price: '$19', billing: '$228 / year, billed annually', href: checkoutLinks.family.annual },
    ]);
  });

  test('monthly toggle swaps every price and back', async ({ page }) => {
    await page.goto('/pricing');
    await page.getByRole('button', { name: 'Monthly' }).click();
    await expect(page.getByRole('button', { name: 'Monthly' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Annual' })).toHaveAttribute('aria-pressed', 'false');
    expect((await read(page)).map((c) => [c.price, c.billing, c.href])).toEqual([
      ['$12', 'billed monthly, cancel anytime', checkoutLinks.individual.monthly],
      ['$20', 'billed monthly, cancel anytime', checkoutLinks.couples.monthly],
      ['$25', 'billed monthly, cancel anytime', checkoutLinks.family.monthly],
    ]);
    await page.getByRole('button', { name: 'Annual' }).click();
    expect((await read(page)).map((c) => c.price)).toEqual(['$9', '$15', '$19']);
    // Rapid toggling never leaves a mixed state.
    for (let i = 0; i < 10; i++) await page.locator('.billing-toggle__btn').nth(i % 2).click();
    expect((await read(page)).map((c) => c.price)).toEqual(['$12', '$20', '$25']);
  });

  test('"3 months free" is hidden from screen readers on Monthly', async ({ page }) => {
    await page.goto('/pricing');
    await page.getByRole('button', { name: 'Monthly' }).click();
    await page.waitForTimeout(400);
    const exposed = await page.locator('.billing-note').evaluate((el) => {
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && !el.closest('[aria-hidden="true"]') && !el.hidden;
    });
    expect(exposed, 'the note is only faded out (opacity 0), so screen readers still read "3 months free" on Monthly').toBe(false);
  });

  test('the price change is announced to screen readers', async ({ page }) => {
    await page.goto('/pricing');
    const live = await page.evaluate(() => [...document.querySelectorAll('[aria-live]')].some((r) => r.querySelector('.price-card__num') || r.closest('.pricing-grid')));
    expect(live, 'pressing Monthly silently changes every price; nothing tells a screen reader user').toBe(true);
  });

  test('toggle buttons are big enough to tap', async ({ page, isMobile }) => {
    test.skip(!isMobile);
    await page.goto('/pricing');
    const box = await page.getByRole('button', { name: 'Monthly' }).boundingBox();
    if (box.height < 44) warnIf(`${Math.round(box.height)}px tall`, 'Annual/Monthly buttons under 44px');
  });

  test('every plan button is a live Stripe checkout link, and no two plans share one', async ({ page }) => {
    await page.goto('/pricing');
    const links = [];
    for (const mode of ['Annual', 'Monthly']) {
      await page.getByRole('button', { name: mode }).click();
      links.push(...(await read(page)).map((c) => c.href));
    }
    for (const href of links) expect(href, 'a plan button that does not go to Stripe').toMatch(/^https:\/\/buy\.stripe\.com\/\w+$/);
    expect(new Set(links).size, 'two plan buttons point at the same Payment Link').toBe(6);
  });

  test('"Not ready yet? Stay in touch." on pricing reaches the signup form', async ({ page }) => {
    await page.goto('/pricing');
    await page.locator('.cta-band__note a').first().evaluate((a) => a.click());
    await expect(page).toHaveURL(/\/stay-in-touch$/);
    await expect(page.locator('#email')).toBeVisible();
  });

  // Emails and old links may still carry ?plan=; the form keeps passing it along.
  for (const plan of ['individual', 'couples', 'family']) {
    test(`a ?plan=${plan} link preselects the plan on the signup form`, async ({ page }) => {
      await page.goto(`/stay-in-touch?plan=${plan}`);
      await expect(page.locator('#plan')).toHaveValue(plan);
    });
  }
});

// ---------------------------------------------------------------------------
// Early-access form (Formspree is always mocked; nothing real is sent)
// ---------------------------------------------------------------------------
test.describe('stay-in-touch form', () => {
  const capture = async (page, reply) => {
    const sent = [];
    await page.route('https://formspree.io/**', async (route) => {
      sent.push(route.request().postData() || '');
      return reply(route);
    });
    return sent;
  };
  const ok = (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  const fieldsOf = (body) => {
    const out = {};
    for (const m of body.matchAll(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g)) out[m[1]] = m[2];
    if (!Object.keys(out).length) for (const [k, v] of new URLSearchParams(body)) out[k] = v;
    return out;
  };
  // Submit with Enter, as many people do. These tests are about attribution, so they
  // avoid scrolling to far-off buttons (smooth scrolling makes mobile WebKit clicks
  // land late); the button, scrolling and tapping are covered by the tests above.
  const submitWith = async (page, email = 'a@example.com') => {
    // The form's script runs just before DOMContentLoaded. Submitting earlier would
    // be a plain no-JavaScript post, which is a different test (see the end of this group).
    await page.waitForLoadState('domcontentloaded');
    await page.fill('#email', email);
    await page.locator('#email').press('Enter');
    await expect(page).toHaveURL(/\/thanks$/);
  };
  // Follow one of our own links the way a click does (same referrer), without scrolling.
  const follow = async (page, selector, url) => {
    await page.locator(selector).first().evaluate((a) => a.click());
    await expect(page).toHaveURL(url);
    await page.waitForLoadState('domcontentloaded');
  };
  // Attribution fields: the first arrival in the tab, and a later arrival through another link.
  const ARRIVAL_FIELDS = ['landing_page', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign'];
  const LATEST_FIELDS = ARRIVAL_FIELDS.map((k) => 'latest_' + k);
  // Arrive on a page as if from another website. Browsers trim real referrers
  // differently (Chromium passes the full address, Safari/WebKit only the site), so
  // these tests set exactly what the page sees. Only the page view whose address
  // carries this call's ?arrival= marker is affected, including its reloads.
  const arriveFrom = async (page, url, referrer) => {
    const marker = 'm' + Math.random().toString(36).slice(2, 10);
    await page.addInitScript(([m, r]) => {
      if (new URLSearchParams(location.search).get('arrival') !== m) return;
      Object.defineProperty(Document.prototype, 'referrer', { configurable: true, get: () => r });
    }, [marker, referrer]);
    await page.goto(url + (url.includes('?') ? '&' : '?') + 'arrival=' + marker);
  };
  // Firefox under Playwright gives no sign that a page view is a reload or back/forward:
  // it reports an ordinary navigation and the history entry comes back unmarked. This
  // makes every engine behave that way, so the code's last fallback is tested everywhere.
  const misreportNavigation = (page) => page.addInitScript(() => {
    const real = performance.getEntriesByType.bind(performance);
    performance.getEntriesByType = (t) => (t === 'navigation' ? [{ type: 'navigate' }] : real(t));
    history.replaceState = () => {};
  });
  const blockStorage = (page) => page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, {
      get() { throw new DOMException('Storage disabled', 'SecurityError'); },
    });
  });

  test('empty submit is blocked and nothing is sent', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto('/stay-in-touch');
    await page.getByRole('button', { name: 'Stay in touch' }).last().click();
    await page.waitForTimeout(500);
    expect(sent.length).toBe(0);
    await expect(page).toHaveURL(/\/stay-in-touch/);
    expect(await page.locator('#email').evaluate((el) => el.matches(':invalid'))).toBe(true);
  });

  for (const bad of ['mary', 'mary@', '@example.com', 'mary example.com']) {
    test(`invalid email "${bad}" is blocked`, async ({ page }) => {
      const sent = await capture(page, ok);
      await page.goto('/stay-in-touch');
      await page.fill('#email', bad);
      await page.locator('form.form-card button[type=submit]').click();
      await page.waitForTimeout(400);
      expect(sent.length).toBe(0);
    });
  }

  test('a valid signup sends the right fields once and lands on /thanks', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto('/?utm_source=linkedin&utm_medium=social&utm_campaign=launch');
    await page.goto('/pricing'); // browse first: tags must survive the visit
    await follow(page, '.cta-band__note a', /\/stay-in-touch$/); // "Not ready yet? Stay in touch."
    await page.fill('#name', 'Test Person');
    await page.fill('#email', 'test+scamprep@example.com');
    await page.selectOption('#role', 'Protect myself');
    await page.fill('#heard_about', 'ChatGPT');
    await page.fill('#worry', 'Phone calls pretending to be my bank. "Quotes", ampersands & émojis are fine.');
    const submit = page.locator('form.form-card button[type=submit]');
    await submit.dblclick(); // impatient double-click
    await expect(page).toHaveURL(/\/thanks$/);
    expect(sent.length, 'double-click must not submit twice').toBe(1);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({ name: 'Test Person', email: 'test+scamprep@example.com', role: 'Protect myself', utm_source: 'linkedin', utm_medium: 'social', utm_campaign: 'launch', landing_page: '/', previous_page: '/pricing', heard_about: 'ChatGPT' });
    expect(f.plan, 'no plan was chosen, so none is sent').toBeUndefined();
    expect(f.worry).toContain('émojis');
    for (const k of LATEST_FIELDS) expect(f[k], k).toBeUndefined();
  });

  test('a signup records the outside site and the page the visit started on', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto('/how-it-works', { referer: 'https://www.google.com/search?q=private' });
    const seen = await page.evaluate(() => document.referrer);
    test.skip(!seen, 'this browser engine does not pass a test referrer to the page');
    await page.goto('/pricing'); // browse first: the landing details must survive the visit
    await follow(page, '.site-footer a[href="/stay-in-touch"]', /\/stay-in-touch$/);
    await submitWith(page);
    const f = fieldsOf(sent[0]);
    // Chromium hands the page the full address; Safari/WebKit trims it to the site
    // first. Either way only the site and path of what the page saw may be sent.
    const s = new URL(seen);
    expect(f.referrer).toBe(s.origin + s.pathname);
    expect(f.referrer).toMatch(/^https:\/\/www\.google\.com\/(search)?$/);
    expect(f).toMatchObject({ landing_page: '/how-it-works', previous_page: '/pricing' });
    expect(f.heard_about, 'an unanswered "How did you hear about us?" is left out').toBeUndefined();
    for (const k of LATEST_FIELDS) expect(f[k], k).toBeUndefined();
  });

  test('query strings and search terms are never sent', async ({ page }) => {
    const sent = await capture(page, ok);
    await arriveFrom(page, '/how-it-works?utm_source=news&email=secret%40example.com', 'https://www.google.com/search?q=private+worry&hl=en');
    await follow(page, '.site-footer a[href="/stay-in-touch"]', /\/stay-in-touch$/);
    await submitWith(page);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({ referrer: 'https://www.google.com/search', landing_page: '/how-it-works', utm_source: 'news', previous_page: '/how-it-works' });
    const values = Object.entries(f).filter(([k]) => k !== 'email').map(([, v]) => v).join(' ');
    for (const leak of ['private', 'secret', 'hl=', '?', 'arrival=']) expect(values, `sent "${leak}"`).not.toContain(leak);
  });

  test('returning through another site keeps each arrival together', async ({ page }) => {
    const sent = await capture(page, ok);
    await arriveFrom(page, '/how-it-works', 'https://www.google.com/');
    await follow(page, '.site-footer a[href="/pricing"]', /\/pricing$/);
    await arriveFrom(page, '/about?utm_source=newsletter&utm_campaign=october', 'https://l.facebook.com/l.php?u=private');
    await follow(page, '.site-footer a[href="/stay-in-touch"]', /\/stay-in-touch$/);
    await submitWith(page);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({
      landing_page: '/how-it-works', referrer: 'https://www.google.com/',
      latest_landing_page: '/about', latest_referrer: 'https://l.facebook.com/l.php',
      latest_utm_source: 'newsletter', latest_utm_campaign: 'october', previous_page: '/about',
    });
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'latest_utm_medium']) expect(f[k], `${k} must not be borrowed from the other arrival`).toBeUndefined();
  });

  test('a campaign link alone, with no referring site, still counts as a return', async ({ page }) => {
    const sent = await capture(page, ok);
    await arriveFrom(page, '/how-it-works', 'https://www.google.com/');
    await page.goto('/pricing?utm_source=email&utm_medium=newsletter');
    await follow(page, '.cta-band__note a', /\/stay-in-touch$/);
    await submitWith(page);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({
      landing_page: '/how-it-works', referrer: 'https://www.google.com/',
      latest_landing_page: '/pricing', latest_utm_source: 'email', latest_utm_medium: 'newsletter', previous_page: '/pricing',
    });
    for (const k of ['utm_source', 'utm_medium', 'latest_referrer']) expect(f[k], k).toBeUndefined();
  });

  test('reloading or going back is not a new arrival', async ({ page }) => {
    const sent = await capture(page, ok);
    await arriveFrom(page, '/how-it-works', 'https://www.google.com/');
    await page.reload();
    await follow(page, '.site-footer a[href="/pricing"]', /\/pricing$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/how-it-works/);
    await follow(page, '.site-footer a[href="/stay-in-touch"]', /\/stay-in-touch$/);
    await submitWith(page);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({ landing_page: '/how-it-works', referrer: 'https://www.google.com/', previous_page: '/how-it-works' });
    for (const k of LATEST_FIELDS) expect(f[k], k).toBeUndefined();
  });

  test('a reload or back still is not a new arrival when the browser reports it as a fresh visit', async ({ page }) => {
    await misreportNavigation(page);
    const sent = await capture(page, ok);
    await arriveFrom(page, '/how-it-works', 'https://www.google.com/');
    await page.reload();
    await follow(page, '.site-footer a[href="/pricing"]', /\/pricing$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/how-it-works/);
    await page.reload();
    await follow(page, '.site-footer a[href="/stay-in-touch"]', /\/stay-in-touch$/);
    await submitWith(page);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({ landing_page: '/how-it-works', referrer: 'https://www.google.com/', previous_page: '/how-it-works' });
    for (const k of LATEST_FIELDS) expect(f[k], k).toBeUndefined();
  });

  for (const misreported of [false, true]) {
    test(`a genuine return to the first source becomes the latest source${misreported ? ', even when reloads look like fresh visits' : ''}`, async ({ page }) => {
      // Google, then LinkedIn, then Google again, all in one tab (found by Codex).
      if (misreported) await misreportNavigation(page);
      const sent = await capture(page, ok);
      await arriveFrom(page, '/how-it-works', 'https://www.google.com/');
      await follow(page, '.site-footer a[href="/pricing"]', /\/pricing$/);
      await arriveFrom(page, '/about', 'https://www.linkedin.com/feed/');
      await follow(page, '.site-footer a[href="/pricing"]', /\/pricing$/);
      await arriveFrom(page, '/how-it-works', 'https://www.google.com/');
      await page.reload(); // a reload after the return changes nothing
      await follow(page, '.site-footer a[href="/stay-in-touch"]', /\/stay-in-touch$/);
      await submitWith(page);
      const f = fieldsOf(sent[0]);
      expect(f).toMatchObject({
        landing_page: '/how-it-works', referrer: 'https://www.google.com/',
        latest_landing_page: '/how-it-works', latest_referrer: 'https://www.google.com/',
        previous_page: '/how-it-works',
      });
    });
  }

  test('with storage blocked, an unknown starting page is left blank, not guessed', async ({ page }) => {
    const sent = await capture(page, ok);
    await blockStorage(page);
    await arriveFrom(page, '/how-it-works', 'https://www.google.com/');
    await follow(page, '.site-footer a[href="/pricing"]', /\/pricing$/);
    await follow(page, '.cta-band__note a', /\/stay-in-touch$/);
    await submitWith(page);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({ previous_page: '/pricing' });
    for (const k of [...ARRIVAL_FIELDS, ...LATEST_FIELDS]) expect(f[k], k).toBeUndefined();
  });

  test('with storage blocked, a visitor who arrives on the form is still credited', async ({ page }) => {
    const sent = await capture(page, ok);
    await blockStorage(page);
    await arriveFrom(page, '/stay-in-touch?utm_source=partner', 'https://www.google.com/');
    await submitWith(page);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({ landing_page: '/stay-in-touch', referrer: 'https://www.google.com/', utm_source: 'partner' });
    for (const k of ['previous_page', ...LATEST_FIELDS]) expect(f[k], k).toBeUndefined();
  });

  test('empty optional fields are left out of the email', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto('/stay-in-touch');
    await page.fill('#email', 'a@example.com');
    await page.locator('form.form-card button[type=submit]').click();
    await expect(page).toHaveURL(/\/thanks$/);
    const f = fieldsOf(sent[0]);
    for (const k of ['plan', 'utm_source', 'utm_medium', 'utm_campaign', 'referrer', 'previous_page', ...LATEST_FIELDS]) expect(f[k], k).toBeUndefined();
    expect(f.landing_page, 'the first page in the tab is a known landing page').toBe('/stay-in-touch');
  });

  for (const [label, reply] of [
    ['Formspree rejects it (422)', (r) => r.fulfill({ status: 422, contentType: 'application/json', body: '{"errors":[{"message":"should be an email"}]}' })],
    ['Formspree is down (500)', (r) => r.fulfill({ status: 500, body: 'error' })],
    ['the network drops', (r) => r.abort('internetdisconnected')],
  ]) {
    test(`when ${label}, the visitor stays on the site and sees what to do`, async ({ page }) => {
      await capture(page, reply);
      await page.goto('/stay-in-touch');
      await page.fill('#email', 'a@example.com');
      await page.locator('form.form-card button[type=submit]').click();
      await page.waitForTimeout(2000);
      expect(new URL(page.url()).hostname, 'visitor was sent off-site to Formspree (or a browser error page)').toBe('localhost');
      await expect(page.locator('form.form-card [role="alert"], form.form-card .form-error'), 'no error message shown').toBeVisible();
      await expect(page.locator('#email'), 'typed email was lost').toHaveValue('a@example.com');
      await expect(page.locator('form.form-card button[type=submit]')).toBeEnabled();
    });
  }

  test('inputs are 16px+ so iPhones do not zoom in on tap', async ({ page }) => {
    await page.goto('/stay-in-touch');
    const sizes = await page.$$eval('form.form-card input:not([type=hidden]), form.form-card select, form.form-card textarea', (els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(16);
  });

  test('without JavaScript the form still posts to Formspree', async ({ browser }) => {
    // Reduced motion turns off the site's smooth scrolling, which otherwise makes mobile
    // WebKit report the button as outside the viewport while it scrolls into view.
    const ctx = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    let posted = false;
    await page.route('https://formspree.io/**', (r) => { posted = r.request().method() === 'POST'; return r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>ok</h1>' }); });
    await page.goto('/stay-in-touch');
    await page.fill('#email', 'a@example.com');
    await page.locator('form.form-card button[type=submit]').click();
    await page.waitForTimeout(800);
    expect(posted).toBe(true);
    await ctx.close();
  });
});

// ---------------------------------------------------------------------------
// Consent form at /consent (Formspree is always mocked; nothing real is sent)
// ---------------------------------------------------------------------------
test.describe('consent form', () => {
  const capture = async (page, reply) => {
    const sent = [];
    await page.route('https://formspree.io/**', async (route) => {
      sent.push(route.request().postData() || '');
      return reply(route);
    });
    return sent;
  };
  const ok = (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  const fieldsOf = (body) => {
    const out = {};
    for (const m of body.matchAll(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g)) out[m[1]] = m[2];
    if (!Object.keys(out).length) for (const [k, v] of new URLSearchParams(body)) out[k] = v;
    return out;
  };
  // A typical invite link: recipient details and the buyer's name, all prefilled.
  const INVITE = '/consent?name=Carol&email=carol%40example.com&phone=2085551234&buyer=Sarah&eid=SP-001';
  const submit = async (page) => {
    // The form's script runs just before DOMContentLoaded; submitting earlier would
    // be a plain no-JavaScript post, which is a different test (see welcome/stay-in-touch).
    await page.waitForLoadState('domcontentloaded');
    await page.locator('#consent-form button[type=submit]').click();
  };

  test('the invite link prefills every field, and they stay editable', async ({ page }) => {
    await page.goto(INVITE);
    await expect(page.locator('#name')).toHaveValue('Carol');
    await expect(page.locator('#email')).toHaveValue('carol@example.com');
    await expect(page.locator('#phone')).toHaveValue('2085551234');
    await expect(page.locator('#buyer')).toHaveValue('Sarah');
    await expect(page.locator('#eid')).toHaveValue('SP-001');
    await expect(page.locator('#intro')).toContainText('Sarah invited you to ScamPrep, and the cost is covered');
    await page.fill('#name', 'Carol Jones');
    await expect(page.locator('#name')).toHaveValue('Carol Jones');
  });

  test('the page stays focused: logo-only header, what-to-expect and privacy links', async ({ page }) => {
    await page.goto('/consent');
    await expect(page.locator('.site-header .logo')).toBeVisible();
    await expect(page.locator('#site-nav')).toHaveCount(0);
    await expect(page.locator('.menu-toggle')).toHaveCount(0);
    await expect(page.locator('main a[href="/what-to-expect"]')).toBeVisible();
    await expect(page.locator('main a[href="/privacy"]')).toBeVisible();
  });

  test('a bare visit leaves the fields blank and the page still works', async ({ page }) => {
    await page.goto('/consent');
    for (const id of ['#name', '#email', '#phone']) await expect(page.locator(id)).toHaveValue('');
    await expect(page.locator('#intro')).toContainText("You've been invited to ScamPrep");
  });

  test('the headline greets the recipient by first name, and keeps the generic line otherwise', async ({ page }) => {
    const heading = page.locator('#heading');
    await page.goto(INVITE);
    await expect(heading).toHaveText("Carol, you're almost enrolled in ScamPrep");
    // The highlight still covers just "almost enrolled".
    await expect(heading.locator('.lit')).toHaveText('almost enrolled');
    // A greeting set on arrival: editing the name field leaves it alone.
    await page.fill('#name', 'Caroline Jones');
    await expect(heading).toHaveText("Carol, you're almost enrolled in ScamPrep");
    const cases = [
      ['joanne%20smith', 'Joanne, you\'re'],
      ['JOANNE', 'Joanne, you\'re'],
      ['mary-jo', 'Mary-Jo, you\'re'],
      ['McKenzie', 'McKenzie, you\'re'],
      ['Jos%C3%A9', 'Jos\u00e9, you\'re'],
      ['', "You're"],
      ['Mom', "You're"],
      ['grandma%20Joanne', "You're"],
      ['Dr.%20Smith', "You're"],
      ['J', "You're"],
      ['Carol123', "You're"],
      ['%3Cb%3Ehi%3C%2Fb%3E', "You're"],
      ['Abcdefghijklmnopqrstuvwxyz', "You're"],
    ];
    for (const [name, lead] of cases) {
      await page.goto(`/consent?name=${name}&buyer=Sarah`);
      await expect(page.locator('#heading-lead')).toHaveText(lead);
      await expect(heading.locator('b')).toHaveCount(0);
    }
    await page.goto('/consent');
    await expect(heading).toHaveText("You're almost enrolled in ScamPrep");
  });

  test('the all-channels box starts checked, with the three behind the caret also checked', async ({ page }) => {
    await page.goto(INVITE);
    await expect(page.locator('#channel_all')).toBeChecked();
    await expect(page.locator('#channel_email')).toBeHidden();
    await page.locator('#channels summary').click();
    for (const id of ['#channel_email', '#channel_text', '#channel_call']) {
      await expect(page.locator(id)).toBeVisible();
      await expect(page.locator(id)).toBeChecked();
    }
  });

  test('the all-channels box drives the three, and any uncheck turns it off', async ({ page }) => {
    await page.goto('/consent');
    await page.waitForLoadState('domcontentloaded');
    // Unchecking the one box opens the list so the person can pick.
    await page.locator('label[for="channel_all"]').click();
    await expect(page.locator('#channels')).toHaveAttribute('open', '');
    for (const id of ['#channel_email', '#channel_text', '#channel_call']) await expect(page.locator(id)).not.toBeChecked();
    // Checking it again checks all three.
    await page.locator('label[for="channel_all"]').click();
    for (const id of ['#channel_email', '#channel_text', '#channel_call']) await expect(page.locator(id)).toBeChecked();
    // Unchecking any single channel turns the all-channels box off.
    await page.locator('label[for="channel_text"]').click();
    await expect(page.locator('#channel_all')).not.toBeChecked();
    // Re-checking the last one turns it back on.
    await page.locator('label[for="channel_text"]').click();
    await expect(page.locator('#channel_all')).toBeChecked();
  });

  test('no channels at all is blocked and nothing is sent', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto(INVITE);
    await page.waitForLoadState('domcontentloaded');
    await page.locator('label[for="channel_all"]').click();
    await submit(page);
    await page.waitForTimeout(500);
    expect(sent.length).toBe(0);
    await expect(page.locator('#form-error')).toBeVisible();
    await expect(page.locator('#form-error')).toContainText('at least one practice channel');
  });

  test('the report question names the buyer, and buyer=self or no buyer hides it', async ({ page }) => {
    await page.goto(INVITE);
    await expect(page.locator('#report-field')).toBeVisible();
    await expect(page.locator('#report-field label')).toContainText('Allow Sarah to see my quarterly Resilience Report');
    await expect(page.locator('#share_report')).toBeChecked();
    await page.goto('/consent?buyer=self');
    await expect(page.locator('#report-field')).toBeHidden();
    await page.goto('/consent');
    await expect(page.locator('#report-field')).toBeHidden();
  });

  test('the info button explains the Resilience Report', async ({ page }) => {
    await page.goto(INVITE);
    await expect(page.locator('#report-tip')).toBeHidden();
    await page.locator('.info__btn').click();
    await expect(page.locator('#report-tip')).toBeVisible();
    await expect(page.locator('#report-tip')).toContainText('Every three months');
    await page.keyboard.press('Escape');
    await page.mouse.move(0, 0); // on a mouse, hovering the icon also shows the tip
    await expect(page.locator('#report-tip')).toBeHidden();
  });

  test('unchecking the share box records an explicit No', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto(INVITE);
    await page.waitForLoadState('domcontentloaded');
    await page.locator('label[for="share_report"]').click();
    await submit(page);
    await expect(page.locator('h1')).toHaveText("You're enrolled");
    expect(fieldsOf(sent[0]).share_report).toBe('No');
  });

  test('empty required fields are blocked and nothing is sent', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto('/consent');
    await submit(page);
    await page.waitForTimeout(500);
    expect(sent.length).toBe(0);
    await expect(page.locator('#form-error')).toBeVisible();
    await expect(page.locator('#setup')).toBeVisible();
  });

  test('a successful submit sends the right fields once and shows the done state', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto(INVITE);
    await submit(page);
    await expect(page.locator('h1')).toHaveText("You're enrolled");
    await expect(page.locator('#done')).toContainText('Your first scam briefing will arrive shortly from hello@getscamprep.com');
    await expect(page.locator('#setup')).toBeHidden();
    await expect(page).toHaveURL(/\/consent/);
    expect(sent.length).toBe(1);
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({
      _subject: 'ScamPrep consent confirmed', form: 'consent', consent_version: 'v2',
      eid: 'SP-001', buyer: 'Sarah', name: 'Carol', email: 'carol@example.com', phone: '2085551234',
      channel_email: 'Yes', channel_text: 'Yes', channel_call: 'Yes', share_report: 'Yes',
    });
    expect(f._gotcha, 'the empty honeypot must be left out').toBeUndefined();
    expect(f.channel_all, 'the all-channels convenience box is not part of the record').toBeUndefined();
  });

  test('an unchecked channel is left out, and no buyer means no report answer', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto('/consent');
    await page.fill('#name', 'Carol');
    await page.fill('#email', 'carol@example.com');
    await page.fill('#phone', '2085551234');
    await page.locator('#channels summary').click();
    await page.locator('label[for="channel_call"]').click();
    await expect(page.locator('#channel_all')).not.toBeChecked();
    await submit(page);
    await expect(page.locator('h1')).toHaveText("You're enrolled");
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({ channel_email: 'Yes', channel_text: 'Yes' });
    expect(f.channel_call, 'unchecked phone-call channel must not be sent').toBeUndefined();
    expect(f.channel_all, 'the all-channels convenience box is not part of the record').toBeUndefined();
    expect(f.share_report, 'self signup has nobody to share the report with').toBeUndefined();
    expect(f.buyer, 'no buyer was given, so none is sent').toBeUndefined();
  });

  test('a mobile number is needed only for text or call practice', async ({ page }) => {
    const sent = await capture(page, ok);
    await page.goto('/consent');
    await page.fill('#name', 'Carol');
    await page.fill('#email', 'carol@example.com');
    await submit(page);
    await page.waitForTimeout(400);
    expect(sent.length, 'text and call practice were still checked, so the submit must wait for a number').toBe(0);
    await expect(page.locator('#form-error')).toContainText('Add your mobile number, or choose email practice only.');
    await page.locator('#channels summary').click();
    await page.locator('label[for="channel_text"]').click();
    await page.locator('label[for="channel_call"]').click();
    await submit(page);
    await expect(page.locator('h1')).toHaveText("You're enrolled");
    const f = fieldsOf(sent[0]);
    expect(f.channel_email).toBe('Yes');
    expect(f.phone, 'no number was given, so none is sent').toBeUndefined();
  });

  for (const [label, reply] of [
    ['Formspree rejects it (422)', (r) => r.fulfill({ status: 422, contentType: 'application/json', body: '{"errors":[{"message":"should be an email"}]}' })],
    ['Formspree is down (500)', (r) => r.fulfill({ status: 500, body: 'error' })],
  ]) {
    test(`when ${label}, the visitor stays on the page and sees what to do`, async ({ page }) => {
      await capture(page, reply);
      await page.goto(INVITE);
      await submit(page);
      await page.waitForTimeout(2500); // a 5xx is retried once after 1.5s before the error shows
      expect(new URL(page.url()).hostname, 'visitor was sent off-site to Formspree (or a browser error page)').toBe('localhost');
      await expect(page.locator('#consent-form [role="alert"]'), 'no error message shown').toBeVisible();
      await expect(page.locator('#email'), 'typed email was lost').toHaveValue('carol@example.com');
      await expect(page.locator('#consent-form button[type=submit]')).toBeEnabled();
      await expect(page.locator('#setup')).toBeVisible();
    });
  }

  test('inputs are 16px+ so iPhones do not zoom in on tap', async ({ page }) => {
    await page.goto('/consent');
    const sizes = await page.$$eval('#consent-form input:not([type=hidden]):not(#_gotcha)', (els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(16);
  });

  test('without JavaScript the form still posts to Formspree', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    let posted = false;
    await page.route('https://formspree.io/**', (r) => { posted = r.request().method() === 'POST'; return r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>ok</h1>' }); });
    await page.goto('/consent');
    await page.fill('#name', 'Carol');
    await page.fill('#email', 'carol@example.com');
    await page.fill('#phone', '2085551234');
    await page.locator('#consent-form button[type=submit]').click();
    await page.waitForTimeout(800);
    expect(posted).toBe(true);
    await ctx.close();
  });
});

// ---------------------------------------------------------------------------
// Welcome form: a "Myself" recipient consents in place (Formspree is mocked)
// ---------------------------------------------------------------------------
test.describe('welcome form self-enrollment', () => {
  const capture = async (page, reply) => {
    const sent = [];
    await page.route('https://formspree.io/**', async (route) => {
      sent.push(route.request().postData() || '');
      return reply(route);
    });
    return sent;
  };
  const ok = (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  const fieldsOf = (body) => {
    const out = {};
    for (const m of body.matchAll(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g)) out[m[1]] = m[2];
    if (!Object.keys(out).length) for (const [k, v] of new URLSearchParams(body)) out[k] = v;
    return out;
  };
  const fillPerson = async (page, n, p) => {
    await page.fill(`#person_${n}_first`, p.first);
    await page.fill(`#person_${n}_last`, p.last);
    await page.fill(`#person_${n}_email`, p.email);
    if (p.cell) await page.fill(`#person_${n}_cell`, p.cell);
    await page.selectOption(`#person_${n}_relationship`, p.rel);
  };
  const start = async (page) => {
    await page.goto('/welcome');
    await page.waitForLoadState('domcontentloaded');
    await page.fill('#buyer_email', 'buyer@example.com');
  };
  const submit = (page) => page.locator('#welcome-form button[type=submit]').click();

  test('choosing Myself reveals the channel consent inside the card', async ({ page }) => {
    await start(page);
    await expect(page.locator('[data-role="self-consent"]')).toBeHidden();
    await expect(page.locator('#self-terms')).toBeHidden();
    await page.selectOption('#person_1_relationship', 'Myself');
    await expect(page.locator('[data-role="self-consent"]')).toBeVisible();
    await expect(page.locator('#person_1_channel_all')).toBeChecked();
    await expect(page.locator('#self-terms')).toBeVisible();
    await expect(page.locator('#self-terms')).toContainText('you agree to receive practice scam emails');
    await page.selectOption('#person_1_relationship', 'Parent');
    await expect(page.locator('[data-role="self-consent"]')).toBeHidden();
    await expect(page.locator('#self-terms')).toBeHidden();
  });

  test('a self-only enrollment consents in place and shows enrolled-now language', async ({ page }) => {
    const sent = await capture(page, ok);
    await start(page);
    await fillPerson(page, 1, { first: 'Carol', last: 'Jones', email: 'carol@example.com', cell: '2085551234', rel: 'Myself' });
    await submit(page);
    await expect(page.locator('#done')).toBeVisible();
    await expect(page.locator('#intro')).toContainText("You're enrolled");
    await expect(page.locator('#intro')).not.toContainText('invite');
    await expect(page.locator('#talking-points')).toBeHidden();
    await expect(page.locator('#next-invite')).toBeHidden();
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({
      person_1_channel_email: 'Yes', person_1_channel_text: 'Yes', person_1_channel_call: 'Yes',
      consent_version: 'v2',
    });
    expect(f.person_1_channel_all, 'the all-channels convenience box is not part of the record').toBeUndefined();
  });

  test('text and call consent needs a cell number; email-only works without one', async ({ page }) => {
    const sent = await capture(page, ok);
    await start(page);
    await fillPerson(page, 1, { first: 'Carol', last: 'Jones', email: 'carol@example.com', rel: 'Myself' });
    await submit(page);
    await page.waitForTimeout(400);
    expect(sent.length).toBe(0);
    await expect(page.locator('#form-error')).toContainText('cell number');
    await page.locator('#person_1_body details summary').click();
    await page.locator('label[for="person_1_channel_text"]').click();
    await page.locator('label[for="person_1_channel_call"]').click();
    await expect(page.locator('#person_1_channel_all')).not.toBeChecked();
    await submit(page);
    await expect(page.locator('#done')).toBeVisible();
    const f = fieldsOf(sent[0]);
    expect(f.person_1_channel_email).toBe('Yes');
    expect(f.person_1_channel_text).toBeUndefined();
    expect(f.person_1_channel_call).toBeUndefined();
  });

  test('an enrollment for someone else sends no channel fields and keeps invite language', async ({ page }) => {
    const sent = await capture(page, ok);
    await start(page);
    await fillPerson(page, 1, { first: 'Mary', last: 'Jones', email: 'mary@example.com', rel: 'Parent' });
    await submit(page);
    await expect(page.locator('#done')).toBeVisible();
    await expect(page.locator('#intro')).toContainText("We'll email Mary an invite shortly from hello@getscamprep.com");
    const f = fieldsOf(sent[0]);
    for (const k of ['person_1_channel_email', 'person_1_channel_text', 'person_1_channel_call', 'consent_version']) {
      expect(f[k], `${k} must not be sent for someone who consents by invite`).toBeUndefined();
    }
    expect(await page.locator('#message').inputValue()).not.toContain("I'm doing it too");
  });

  test('buyer plus parent: enrolled plus invite language, and the heads-up says so', async ({ page }) => {
    const sent = await capture(page, ok);
    await start(page);
    await fillPerson(page, 1, { first: 'Carol', last: 'Jones', email: 'carol@example.com', cell: '2085551234', rel: 'Myself' });
    await page.locator('#add-person').click();
    await fillPerson(page, 2, { first: 'Mary', last: 'Jones', email: 'mary@example.com', rel: 'Parent' });
    await submit(page);
    await expect(page.locator('#done')).toBeVisible();
    await expect(page.locator('#intro')).toContainText("You're enrolled. We'll email Mary an invite shortly from hello@getscamprep.com");
    await expect(page.locator('#next-invite')).toContainText("You're already enrolled");
    expect(await page.locator('#message').inputValue()).toContain("I'm doing it too.");
    expect(await page.locator('#message').inputValue()).toContain('email soon from hello@getscamprep.com to confirm your enrollment');
    const f = fieldsOf(sent[0]);
    expect(f).toMatchObject({ person_1_channel_email: 'Yes', consent_version: 'v2' });
    expect(f.person_2_channel_email, 'the parent consents on /consent, not here').toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// FAQ accordions
// ---------------------------------------------------------------------------
for (const path of ['/', '/faq', '/pricing', '/solutions']) {
  test(`FAQ on ${path} opens and closes by click and keyboard`, async ({ page, isMobile, browserName }) => {
    await page.goto(path);
    const items = page.locator('details.faq-item');
    const n = await items.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const d = items.nth(i);
      await d.locator('summary').click();
      await expect(d).toHaveAttribute('open', '');
      await expect(d.locator('.faq-body')).toBeVisible();
      await d.locator('summary').click();
      await expect(d).not.toHaveAttribute('open', '');
    }
    if (!isMobile && browserName !== 'webkit') {
      await items.first().locator('summary').focus();
      await page.keyboard.press('Enter');
      await expect(items.first()).toHaveAttribute('open', '');
      await page.keyboard.press('Space');
      await expect(items.first()).not.toHaveAttribute('open', '');
    }
  });
}

// ---------------------------------------------------------------------------
// Homepage walkthrough ("How it works" steps + phone)
// ---------------------------------------------------------------------------
test.describe('home walkthrough', () => {
  test('wide screens: choosing a step shows its scene on the phone', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    const cards = page.locator('.hiw__card');
    for (let i = 0; i < 4; i++) {
      await cards.nth(i).click();
      await expect(cards.nth(i)).toHaveAttribute('aria-pressed', 'true');
      for (let j = 0; j < 4; j++) if (j !== i) await expect(cards.nth(j)).toHaveAttribute('aria-pressed', 'false');
      await expect(page.locator(`#phone-demo .scene[data-scene="${i}"]`)).toBeVisible();
      await expect(page.locator('#phone-demo .scene:visible')).toHaveCount(1);
      await expect(cards.nth(i).locator('.hiw__card-teaser > span')).toBeVisible();
    }
  });

  test('wide screens: phone messages finish arriving for every step', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await page.locator('#how').scrollIntoViewIfNeeded();
    for (let i = 0; i < 4; i++) {
      await page.locator('.hiw__card').nth(i).click();
      await page.waitForTimeout(6000);
      const hidden = await page.$$eval(`#phone-demo .scene[data-scene="${i}"] .beat`, (bs) => bs.filter((b) => Number(getComputedStyle(b).opacity) < 0.99).length);
      expect(hidden, `step ${i + 1}: some messages never appeared`).toBe(0);
    }
  });

  test('small screens: each step opens its example in place, and closes again', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const cards = page.locator('.hiw__card');
    await expect(cards.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#hiw-example-0')).toBeVisible();
    await page.locator('#how').scrollIntoViewIfNeeded();
    // Bring the step fully into view first. Otherwise the test tool scrolls the page
    // itself before tapping (WebKit does this when a step is cut off at the bottom),
    // which looks like a jump but is not the site moving.
    await cards.nth(2).scrollIntoViewIfNeeded();
    // The site scrolls smoothly, so wait until the page has stopped moving before
    // measuring. A measurement taken mid-scroll looks like a jump later.
    const settled = async () => {
      let last = -1;
      for (let k = 0; k < 40; k++) {
        const y = await page.evaluate(() => window.scrollY);
        if (y === last) return;
        last = y;
        await page.waitForTimeout(100);
      }
    };
    await settled();
    const firstTop = (await cards.nth(0).boundingBox()).y;
    await cards.nth(2).click();
    await expect(cards.nth(2)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#hiw-example-2')).toBeVisible();
    await settled();
    expect(Math.abs((await cards.nth(0).boundingBox()).y - firstTop), 'content above the tapped step jumped').toBeLessThan(2);
    await page.locator('#hiw-example-2').scrollIntoViewIfNeeded();
    await page.waitForTimeout(3000);
    const hidden = await page.$$eval('#hiw-example-2 .beat', (bs) => bs.filter((b) => Number(getComputedStyle(b).opacity) < 0.99).length);
    expect(hidden, 'opened example stayed blank').toBe(0);
    await cards.nth(2).click();
    await expect(cards.nth(2)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#hiw-example-2')).toBeHidden();
  });

  test('rotating/resizing between layouts keeps a sensible state', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await page.locator('.hiw__card').nth(2).click();
    await page.setViewportSize({ width: 800, height: 1100 });
    await page.waitForTimeout(300);
    await expect(page.locator('.hiw__example:visible')).not.toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.waitForTimeout(300);
    await expect(page.locator('#phone-demo .scene:visible')).toHaveCount(1);
    await expect(page.locator('.hiw__example:visible')).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------
// Solutions page
// ---------------------------------------------------------------------------
test.describe('solutions page', () => {
  test('"runs on autopilot" panels open on tap and stay open', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch behavior');
    await page.goto('/solutions');
    const panels = page.locator('.runs__panel');
    for (let i = 0; i < await panels.count(); i++) {
      await panels.nth(i).tap();
      await page.waitForTimeout(500);
      await expect(panels.nth(i), `panel ${i + 1} did not stay open after a tap`).toHaveAttribute('aria-expanded', 'true');
      await expect(panels.nth(i).locator('.runs__body > span')).toBeVisible();
    }
  });

  test('"runs on autopilot" panels open on hover and keyboard focus', async ({ page, isMobile, browserName }) => {
    test.skip(isMobile);
    await page.goto('/solutions');
    const p = page.locator('.runs__panel').first();
    await p.hover();
    await expect(p).toHaveAttribute('aria-expanded', 'true');
    await page.mouse.move(0, 0);
    await expect(p).toHaveAttribute('aria-expanded', 'false');
    await p.click(); // a click on an open (hovered) panel must not close it
    await expect(p).toHaveAttribute('aria-expanded', 'true');
    await page.mouse.move(0, 0);
    if (browserName !== 'webkit') {
      // Keyboard: Tab from the element just before the first panel.
      await page.locator('.runs').evaluate((el) => {
        const b = document.createElement('button'); b.id = 'tab-start'; b.textContent = 'start';
        el.parentElement.insertBefore(b, el);
      });
      await page.locator('#tab-start').focus();
      await page.keyboard.press('Tab');
      await expect(p).toBeFocused();
      await expect(p, 'keyboard focus should open the panel').toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Tab');
      await expect(p).toHaveAttribute('aria-expanded', 'false');
    }
  });

  test('advisor price slider: keyboard, limits, and math', async ({ page, browserName }) => {
    await page.goto('/solutions');
    const slider = page.locator('#op-slider');
    await slider.scrollIntoViewIfNeeded();
    const read = async () => ({
      per: await page.locator('#op-per').textContent(),
      total: Number((await page.locator('#op-total').textContent()).replace(/[$,]/g, '')),
      count: await page.locator('#op-count').textContent(),
    });
    expect((await read()).count).toBe('60');
    await slider.focus();
    await page.keyboard.press('Home');
    expect(await read()).toEqual({ per: '$8', total: 80, count: '10' });
    await page.keyboard.press('End');
    expect(await read()).toEqual({ per: '$4', total: 2000, count: '500+' });
    // A bigger group must never cost less in total than a smaller one.
    await page.keyboard.press('Home');
    let prev = await read();
    const drops = [];
    for (let i = 0; i < 49; i++) {
      await page.keyboard.press('ArrowRight');
      const cur = await read();
      if (cur.total < prev.total) drops.push(`${prev.count}→${cur.count} people: $${prev.total} → $${cur.total}`);
      prev = cur;
    }
    warnIf(drops, 'advisor slider total drops when people are added');
  });

  test('advisor slider announces people, not just a number', async ({ page }) => {
    await page.goto('/solutions');
    const vt = await page.locator('#op-slider').getAttribute('aria-valuetext');
    if (!/people/.test(vt || '')) warnIf('screen readers hear the number with no unit or price', 'advisor slider label');
  });

  test('book-a-call links point at the booking page', async ({ page }) => {
    await page.goto('/solutions');
    const hrefs = await page.$$eval('a', (as) => as.filter((a) => /book|call/i.test(a.textContent)).map((a) => a.getAttribute('href')));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const h of hrefs) expect(h).toBe('https://cal.com/scamprep/partner-call');
  });
});

// ---------------------------------------------------------------------------
// With JavaScript off, nothing is hidden
// ---------------------------------------------------------------------------
test.describe('no JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const path of ['/', '/pricing', '/solutions', '/how-it-works', '/why-it-works']) {
    test(`${path} shows all of its content`, async ({ page }) => {
      await page.goto(path);
      await page.waitForTimeout(4000); // CSS-only entrance animations still run without JS
      const hiddenText = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('main p, main li, main h2, main h3, main .beat, main .runs__body > span, main .hiw__card-teaser > span')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          let op = 1;
          for (let n = el; n && n.nodeType === 1; n = n.parentElement) op *= Number(getComputedStyle(n).opacity);
          if (op < 0.99 && el.textContent.trim()) out.push(el.textContent.trim().slice(0, 50));
        }
        return out;
      });
      expect(hiddenText).toEqual([]);
    });
  }
});
