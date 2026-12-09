// @ts-check
const { test, expect } = require('@playwright/test');

// Lead paths that ad visitors use: the phone call bar, the review badge on landing
// pages, and the contact form. Formspree and Google Ads are never actually called
// here: their requests are answered locally so no test ever records a real lead.

const isPhone = (page) => (page.viewportSize()?.width ?? 1280) < 768;
const ADS_ENDPOINTS = /(googleadservices\.com|doubleclick\.net|google\.com\/(pagead|ccm|rmkt))/;

test.beforeEach(async ({ page }) => {
  await page.route(ADS_ENDPOINTS, (route) => route.fulfill({ status: 204, body: '' }));
});

test.describe('Call bar', () => {
  test('phones get the pinned call bar, larger screens the floating button', async ({ page }) => {
    await page.goto('/');
    const bar = page.getByTestId('mobile-call-bar');
    const floating = page.locator('a[aria-label="Call AMW Cooling and Heating"]');
    if (isPhone(page)) {
      await expect(bar).toBeVisible();
      await expect(bar.locator('a[href="tel:+19363311339"]')).toBeVisible();
      await expect(floating).toBeHidden();
    } else {
      await expect(bar).toBeHidden();
      await expect(floating).toBeVisible();
    }
  });

  test('call bar does not cover the chat button or the end of the page', async ({ page }) => {
    test.skip(!isPhone(page), 'phones only');
    await page.goto('/');
    const bar = page.getByTestId('mobile-call-bar');
    const chat = page.locator('button').filter({ hasText: /chat|help|message/i }).first();
    await expect(chat).toBeVisible();
    const barBox = await bar.boundingBox();
    const chatBox = await chat.boundingBox();
    expect(chatBox.y + chatBox.height).toBeLessThanOrEqual(barBox.y);

    // Scrolled to the very bottom, the last footer line sits above the bar.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    const lastFooterBottom = await page.evaluate(() => {
      const f = document.querySelector('footer');
      const els = f ? [...f.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().height > 0) : [];
      return els.length ? Math.max(...els.map((e) => e.getBoundingClientRect().bottom)) : 0;
    });
    const barTop = (await bar.boundingBox()).y;
    expect(lastFooterBottom).toBeLessThanOrEqual(barTop + 1);
  });

  test('Book goes to the booking calendar on the contact page', async ({ page }) => {
    test.skip(!isPhone(page), 'phones only');
    await page.goto('/services/ac-repair');
    await page.getByTestId('mobile-call-bar').getByRole('link', { name: /book/i }).click();
    await expect(page).toHaveURL(/\/contact#book-a-service$/);
    await expect(page.locator('#book-a-service')).toBeInViewport({ ratio: 0.1 });
  });
});

test.describe('Review badge', () => {
  for (const path of ['/services/ac-repair', '/services/heating-repair/conroe-tx', '/contact']) {
    test(`${path} shows the Google rating near the top`, async ({ page }) => {
      await page.goto(path);
      const badge = page.getByTestId('review-badge');
      await expect(badge).toBeVisible();
      await expect(badge).toContainText(/\d\.\d/);
      await expect(badge).toContainText(/from \d+ Google reviews/);
    });
  }
});

test.describe('Contact form', () => {
  const fill = async (page) => {
    await page.fill('#contact-name', 'Test Person');
    await page.fill('#contact-email', 'test@example.com');
    await page.fill('#contact-message', 'Playwright test, not a real request.');
  };

  test('sends in the background, shows a thank-you and records a lead', async ({ page }) => {
    let posted = null;
    await page.route('https://formspree.io/**', async (route) => {
      posted = { accept: route.request().headers()['accept'], body: route.request().postData() || '' };
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await page.goto('/contact');
    await fill(page);
    await page.getByRole('button', { name: 'Send Message' }).click();
    await expect(page.getByTestId('contact-form-sent')).toBeVisible();
    await expect(page).toHaveURL(/\/contact$/);
    expect(posted).not.toBeNull();
    expect(posted.accept).toContain('application/json');
    expect(posted.body).toContain('test@example.com');
    const leadEvents = await page.evaluate(() =>
      (window.dataLayer || []).filter((a) => a && a[0] === 'event' && a[1] === 'generate_lead').length
    );
    expect(leadEvents).toBe(1);
  });

  test('a failed send keeps the form and offers the phone number', async ({ page }) => {
    await page.route('https://formspree.io/**', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"x"}' })
    );
    await page.goto('/contact');
    await fill(page);
    await page.getByRole('button', { name: 'Send Message' }).click();
    await expect(page.locator('form [role="alert"]')).toContainText('(936) 331-1339');
    await expect(page.locator('#contact-email')).toHaveValue('test@example.com');
    const leadEvents = await page.evaluate(() =>
      (window.dataLayer || []).filter((a) => a && a[0] === 'event' && a[1] === 'generate_lead').length
    );
    expect(leadEvents).toBe(0);
  });
});

test.describe('Google tag timing', () => {
  test('ad visitors (gclid) load the Google tag right away', async ({ page }) => {
    const started = Date.now();
    const tagRequest = page.waitForRequest((r) => r.url().startsWith('https://www.googletagmanager.com/gtag/js'), { timeout: 2500 });
    await page.goto('/?gclid=TEST_CLICK_ID', { waitUntil: 'domcontentloaded' });
    await tagRequest;
    expect(Date.now() - started).toBeLessThan(2500);
  });
});

test.describe('Google Ads conversions', () => {
  // Conversion requests are captured and answered locally: nothing reaches Google.
  test('ad visitor phone tap and contact form each send their conversion', async ({ page }) => {
    const hits = [];
    const blocked = [];
    page.on('console', (m) => {
      if (/Content Security Policy|Refused to/i.test(m.text()) && /google|doubleclick|formspree/i.test(m.text())) blocked.push(m.text());
    });
    await page.route(/(googleadservices\.com|doubleclick\.net|google\.com\/(pagead|ccm|rmkt))/, (route) => {
      hits.push(route.request().url());
      return route.fulfill({ status: 204, body: '' });
    });
    await page.route('https://formspree.io/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })
    );

    await page.goto('/contact?gclid=TEST_CLICK_ID');
    await expect.poll(() => page.evaluate(() => document.cookie.includes('_gcl_aw')), { timeout: 10000 }).toBe(true);

    // Phone tap (default action blocked so the test browser doesn't try to dial).
    await page.evaluate(() => {
      const a = document.querySelector('main a[href^="tel:"]');
      a.addEventListener('click', (e) => e.preventDefault(), { once: true });
      a.click();
    });
    await expect.poll(() => hits.some((u) => u.includes('MuzMCOTk_cgdENfbpKlD')), { timeout: 10000 }).toBe(true);

    await page.fill('#contact-name', 'Test Person');
    await page.fill('#contact-email', 'test@example.com');
    await page.fill('#contact-message', 'Playwright test, not a real request.');
    await page.getByRole('button', { name: 'Send Message' }).click();
    await expect(page.getByTestId('contact-form-sent')).toBeVisible();
    await expect.poll(() => hits.some((u) => u.includes('SHwNCOHk_cgdENfbpKlD')), { timeout: 10000 }).toBe(true);

    expect(blocked).toEqual([]);
  });
});
