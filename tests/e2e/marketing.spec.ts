import { expect, test } from '@playwright/test';

test('the footer draws the uploaded infinity mark with the uppercase TRUVO wordmark', async ({
  page,
}) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('DRAG ANY ANCHOR NODE')).toHaveCount(0);
  await expect(page.getByText('TRUVO · INTERACTIVE SIGNATURE')).toHaveCount(0);
  expect(
    await page
      .getByRole('region', { name: 'Interactive Truvo logo and wordmark' })
      .evaluate((element) => getComputedStyle(element).borderTopWidth),
  ).toBe('0px');
  const canvas = page
    .getByRole('region', { name: 'Interactive Truvo logo and wordmark' })
    .locator('canvas');
  await canvas.scrollIntoViewIfNeeded();

  await expect
    .poll(() =>
      canvas.evaluate((element: HTMLCanvasElement) => {
        const { width, height } = element;
        const pixels = element.getContext('2d')!.getImageData(0, 0, width, height).data;
        let orangeLeft = width;
        let orangeTop = height;
        let orangeBottom = -1;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const offset = (y * width + x) * 4;
            if (pixels[offset] < 230 || pixels[offset + 1] > 60 || pixels[offset + 3] < 240)
              continue;
            orangeLeft = Math.min(orangeLeft, x);
            orangeTop = Math.min(orangeTop, y);
            orangeBottom = Math.max(orangeBottom, y);
          }
        }
        if (orangeBottom < 0) return false;

        let markTop = height;
        let markBottom = -1;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < orangeLeft - 2; x++) {
            if (pixels[(y * width + x) * 4 + 3] < 240) continue;
            markTop = Math.min(markTop, y);
            markBottom = Math.max(markBottom, y);
          }
        }
        const markHeight = markBottom - markTop;
        const letterHeight = orangeBottom - orangeTop;
        return markHeight >= letterHeight * 1.1 && markHeight <= letterHeight * 1.3;
      }),
    )
    .toBe(true);
});

test('homepage hydrates, navigation works, and layout fits the viewport', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Make your next');
  await expect(page).toHaveTitle(/Nexus Lab/);
  expect(
    await page.locator('body').evaluate((element) => getComputedStyle(element).fontFamily),
  ).toContain('sans-serif');
  const toggle = page.getByRole('button', { name: 'Open navigation menu' });
  if (info.project.name.startsWith('mobile')) {
    await toggle.click();
    await expect(page.getByRole('button', { name: 'Close navigation menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
  }
  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Contact', exact: true })
    .click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator('#contact')).toBeInViewport();
  await expect(page.getByRole('button', { name: /Let's work together/i })).toBeVisible();
  if (info.project.name.startsWith('mobile'))
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('contact.png') });
  expect(errors).toEqual([]);
});

test('integrated LET’S TALK booking and project enquiry flow works end-to-end inside #contact', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.route('**/api/booking/availability**', async (route) => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const futureDay = String(Math.min(today.getDate() + 1, 28)).padStart(2, '0');
    const dateKey = `${y}-${m}-${futureDay}`;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        host: {
          hostName: 'TRUVO',
          eventTitle: '15 Min Meeting',
          durationMinutes: 15,
          platform: 'Google Meet',
          timeZone: 'Asia/Colombo',
          googleMeetConfigured: true,
        },
        slotsByDate: {
          [dateKey]: [
            { date: dateKey, startUtc: `${dateKey}T04:30:00.000Z` },
            { date: dateKey, startUtc: `${dateKey}T05:00:00.000Z` },
            { date: dateKey, startUtc: `${dateKey}T06:15:00.000Z` },
          ],
        },
      }),
    });
  });

  await page.route('**/api/booking/reservations**', async (route) => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{"released":true}',
      });
      return;
    }
    const body = route.request().postDataJSON() as { slotStart: string };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        supported: true,
        reservationUid: 'res_e2e_1',
        slotStart: body.slotStart,
        reservationUntil: '2099-12-31T00:00:00.000Z',
      }),
    });
  });

  await page.route('**/api/booking/submit', async (route) => {
    const body = route.request().postDataJSON() as { slot: { startUtc: string } };
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        booking: {
          uid: 'bk_e2e_truvo',
          status: 'accepted',
          startUtc: body.slot.startUtc,
          meetingDateLabel: 'Upcoming Meeting Date',
          meetingTimeLabel: '10:00 AM',
          timeZone: 'Asia/Colombo',
          meetingUrl: 'https://meet.google.com/trv-e2e-meet',
          hostName: 'TRUVO',
          eventTitle: '15 Min Meeting',
          durationMinutes: 15,
          platform: 'Google Meet',
        },
        notification: { status: 'sent' },
      }),
    });
  });

  await page.goto('/#contact', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#contact')).toHaveCount(1);
  await expect(page.getByText(/LET'S CONNECT/i)).toHaveCount(0);
  await expect(page.getByText('PROJECT ENQUIRY')).toHaveCount(0);
  await expect(page.locator('a[href*="cal.com"]')).toHaveCount(0);

  // Step 0: LET'S WORK TOGETHER → PERFECT / LET'S TALK → BOOK A CALL
  await page.getByRole('button', { name: /Let's work together/i }).click();
  await expect(page.locator('#contact')).toHaveAttribute('data-stage', 'success');
  await expect(page.getByText('PERFECT')).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: /LET'S TALK/i })).toBeVisible();
  await expect(page.getByText('15 MIN INTRO CALL')).toBeVisible();

  await page
    .locator('#contact')
    .getByRole('button', { name: /BOOK A CALL/i })
    .click();

  // Step 1: Email entry + inline validation
  await expect(page.getByText("Let's start with your email.")).toBeVisible();
  await page.getByLabel(/Email address/i).fill('bad-email');
  await page.getByRole('button', { name: /CONTINUE/i }).click();
  await expect(page.locator('#contact').getByRole('alert')).toContainText(/valid email/i);
  await page.getByLabel(/Email address/i).fill('founder@truvo.lk');
  await page.getByRole('button', { name: /CONTINUE/i }).click();

  // Step 2: 3-column calendar + views + 12h/24h (shows user's real email + avatar, never example name)
  await expect(page.getByText('founder@truvo.lk')).toBeVisible();
  await expect(page.getByText(/Jatin Yadav/i)).toHaveCount(0);
  await expect(page.getByText('15 Min Meeting')).toBeVisible();
  await expect(page.getByText('Google Meet')).toBeVisible();
  await expect(page.getByText('Asia/Colombo')).toBeVisible();
  await page.getByRole('button', { name: 'Weekly' }).click();
  await page.getByRole('button', { name: 'Column' }).click();
  await page.getByRole('button', { name: 'Monthly' }).click();
  await page.getByRole('button', { name: '24h' }).click();
  await expect(page.getByRole('button', { name: /10:00/i })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('booking-calendar.png') });

  // Step 3: Project Enquiry
  await page.getByRole('button', { name: /10:00/i }).click();
  await expect(page.getByRole('heading', { level: 3, name: 'PROJECT ENQUIRY' })).toBeVisible();
  await expect(page.getByText('founder@truvo.lk').first()).toBeVisible();
  await page.getByLabel(/Full Name/i).fill('Kavindu Silva');
  await page.getByLabel(/Company \/ Brand Name/i).fill('TRUVO Partner');
  await page.getByLabel(/Project Details/i).fill('Full brand strategy and website rebuild.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('booking-enquiry.png') });

  // Step 4: Submit once → Booking Success
  await page.getByRole('button', { name: /CONFIRM PROJECT ENQUIRY/i }).click();
  await expect(page.getByText('BOOKING CONFIRMED', { exact: true })).toBeVisible();
  await expect(page.getByText('bk_e2e_truvo')).toBeVisible();
  await expect(page.getByRole('link', { name: /JOIN GOOGLE MEET/i })).toHaveAttribute(
    'href',
    'https://meet.google.com/trv-e2e-meet',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('booking-success.png') });
  expect(errors).toEqual([]);
});

test('FAQ section renders immediately after #contact and before footer with working accordion', async ({
  page,
}, info) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const orderCheck = await page.evaluate(() => {
    const contact = document.getElementById('contact');
    const faq = document.getElementById('faq');
    const footer = document.querySelector('footer');
    if (!contact || !faq || !footer) return false;
    return (
      contact.nextElementSibling === faq &&
      Boolean(faq.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING)
    );
  });
  expect(orderCheck).toBe(true);

  const faq = page.locator('#faq');
  await faq.scrollIntoViewIfNeeded();
  await expect(faq.getByText('FREQUENTLY ASKED QUESTIONS')).toBeVisible();
  await expect(
    faq.getByRole('heading', {
      level: 2,
      name: /Everything you need to know before we build something great\./i,
    }),
  ).toBeVisible();

  const firstQuestion = faq.getByRole('button', { name: 'What services does TRUVO offer?' });
  const thirdQuestion = faq.getByRole('button', { name: 'How does the process work?' });
  await expect(firstQuestion).toHaveAttribute('aria-expanded', 'true');
  await expect(thirdQuestion).toHaveAttribute('aria-expanded', 'false');

  await thirdQuestion.click();
  await expect(thirdQuestion).toHaveAttribute('aria-expanded', 'true');
  await expect(firstQuestion).toHaveAttribute('aria-expanded', 'false');
  await expect(faq.getByText(/We begin by understanding your business/i)).toBeVisible();

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('faq-section.png') });
});

test('work filtering shows only the selected project and restores all projects', async ({
  page,
}) => {
  await page.goto('/#work', { waitUntil: 'domcontentloaded' });
  const group = page.getByRole('group', { name: 'Filter projects' });
  const projects = page.locator('.work-slide');
  const titles = [
    'A clearer point of view.',
    'Ideas with momentum.',
    'Less friction. More action.',
  ];
  await expect(projects).toHaveCount(3);
  await expect(projects.locator('h3')).toHaveText(titles);

  for (const [index, filter] of ['Brand', 'Creative', 'Digital'].entries()) {
    const button = group.getByRole('button', { name: filter, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(group.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(projects).toHaveCount(1);
    await expect(projects.locator('h3')).toHaveText([titles[index]]);
    await expect(projects.locator('h3')).toBeVisible();
  }

  const all = group.getByRole('button', { name: 'All', exact: true });
  await all.click();
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expect(projects).toHaveCount(3);
  await expect(projects.locator('h3')).toHaveText(titles);
});

test('animated page mounts and scrolls without runtime errors', async ({ page }) => {
  // Headless CI can initialize WebGL and compile its first shaders in software.
  // Keep a bounded readiness wait without relaxing assertions for other tests.
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(
    page.locator('.hero-3d-canvas--ready, .hero-3d-fallback .hero-visual__core').first(),
  ).toBeVisible({ timeout: 30000 });
  await page.locator('#approach').scrollIntoViewIfNeeded();
  await expect(page.locator('#approach')).toBeVisible();
  const approach = page.locator('#approach');
  await expect(
    approach.getByRole('heading', { name: 'A clear path from ambition to action.' }),
  ).toBeVisible();
  await expect(page.locator('#primary-navigation a[href="#approach"]')).toHaveCount(0);
  await expect(page.locator('footer a[href="#approach"]')).toHaveCount(1);
  await expect(
    approach.getByRole('group', { name: 'Process stages' }).getByRole('button'),
  ).toHaveCount(4);
  await expect(
    approach.getByText(/Good work comes from a good process|Shared Direction/i),
  ).toHaveCount(0);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: /Let's work together/i })).toBeVisible();
  expect(errors).toEqual([]);
});

test('static content remains readable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Make your next');
    await expect(page.locator('#services')).toBeVisible();
    await expect(page.locator('#contact')).toBeVisible();
  } finally {
    await context.close();
  }
});

test('WebGL-unavailable devices receive a readable hero fallback', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      if (String(args[0]).startsWith('webgl')) return null;
      return original.apply(this, args);
    } as typeof original;
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero-3d-fallback .hero-visual__core')).toContainText('STRATEGY');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.locator('#work').scrollIntoViewIfNeeded();
  await expect(page.locator('#work')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('metadata routes and missing pages return correct responses', async ({ request }) => {
  expect((await request.get('/robots.txt')).status()).toBe(200);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).not.toContain('<loc>/</loc>');
  expect((await request.get('/missing-page')).status()).toBe(404);
});

test('privacy policy is readable before submission and unconfigured production intake fails closed', async ({
  page,
  request,
}, info) => {
  await page.goto('/privacy');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Enquiry privacy policy' }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cal.com privacy notice' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to contact' })).toHaveAttribute(
    'href',
    '/#contact',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('privacy.png'), fullPage: true });
  const response = await request.post('/api/booking/submit', {
    headers: { origin: 'http://127.0.0.1:3100' },
    data: {},
  });
  expect(response.status()).toBe(503);
  expect(response.headers()['cache-control']).toBe('no-store');
  expect(await response.text()).not.toMatch(/api.key|token|secret|enquiry contents/i);
});

test('Firestore projects render on the server while drafts and invalid publications stay private', async ({
  request,
  page,
}) => {
  const response = await request.get('/');
  const html = await response.text();
  expect(html).toContain('A clearer point of view.');
  expect(html).not.toContain('Private draft never expose');
  expect(html).not.toContain('Confidential draft details');
  expect(html).not.toContain('Invalid published content never expose');
  await page.goto('/projects/brand-project');
  await expect(
    page.getByRole('heading', { level: 1, name: 'A clearer point of view.' }),
  ).toBeVisible();
  await expect(page.getByRole('img', { name: 'Brand project visual' })).toBeVisible();
  expect((await request.get('/projects/private-draft')).status()).toBe(404);
  expect((await request.get('/projects/invalid-project')).status()).toBe(404);
  await page.goto('/manage/projects');
  await expect(page.getByRole('textbox', { name: 'Email', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New project' })).toHaveCount(0);
});

test('archived and deleted project URLs become not found on the next public request', async ({
  request,
}) => {
  const endpoint =
    'http://127.0.0.1:8080/v1/projects/demo-truvo-projects/databases/(default)/documents/projects/11111111-1111-4111-8111-111111111111?updateMask.fieldPaths=status';
  const documentEndpoint = endpoint.split('?')[0];
  const headers = { Authorization: 'Bearer owner' };
  const original = await request.get(documentEndpoint, { headers });
  expect(original.ok()).toBe(true);
  const originalDocument = await original.json();
  const update = async (status: string) => {
    const response = await request.patch(endpoint, {
      headers: { Authorization: 'Bearer owner' },
      data: { fields: { status: { stringValue: status } } },
    });
    expect(response.ok()).toBe(true);
  };
  expect((await request.get('/projects/brand-project')).status()).toBe(200);
  try {
    await update('archived');
    expect((await request.get('/projects/brand-project')).status()).toBe(404);
    expect(await (await request.get('/')).text()).not.toContain('A clearer point of view.');
    const removed = await request.delete(documentEndpoint, { headers });
    expect(removed.ok()).toBe(true);
    expect((await request.get('/projects/brand-project')).status()).toBe(404);
  } finally {
    const restored = await request.patch(documentEndpoint, {
      headers,
      data: { fields: originalDocument.fields },
    });
    expect(restored.ok()).toBe(true);
  }
});

test('Firestore visibility removes project markup and navigation without breaking the remaining layout', async ({
  page,
  request,
}) => {
  const endpoint =
    'http://127.0.0.1:8080/v1/projects/demo-truvo-projects/databases/(default)/documents/siteSettings/projects';
  const headers = { Authorization: 'Bearer owner' };
  const original = await (await request.get(endpoint, { headers })).json();
  const setFields = async (fields: unknown) => {
    expect((await request.patch(endpoint, { headers, data: { fields } })).ok()).toBe(true);
  };
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await setFields({ enabled: { booleanValue: false }, revision: { integerValue: '2' } });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(page.locator('#work')).toHaveCount(0);
    await expect(page.locator('header a[href="#work"], footer a[href="#work"]')).toHaveCount(0);
    await page.locator('#approach').scrollIntoViewIfNeeded();
    await expect(page.locator('#approach')).toBeVisible();
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect(page.locator('#contact')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.goto('/blog');
    await expect(page.locator('header a[href="#work"]')).toHaveCount(0);
    expect((await request.get('/projects/brand-project')).status()).toBe(200);
    // Missing and invalid settings use the same documented hidden fallback.
    expect((await request.delete(endpoint, { headers })).ok()).toBe(true);
    await page.goto('/');
    await expect(page.locator('#work')).toHaveCount(0);
    await setFields({ enabled: { stringValue: 'true' }, revision: { integerValue: '1' } });
    await page.goto('/');
    await expect(page.locator('#work')).toHaveCount(0);
    await expect(page.locator('a[href="#work"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await setFields(original.fields);
  }
  await page.goto('/');
  await expect(page.locator('#work')).toBeVisible();
  await expect(page.locator('header a[href="#work"], footer a[href="#work"]')).toHaveCount(2);
});

test('an enabled section with no eligible published projects leaves neither an empty section nor navigation links', async ({
  page,
  request,
}) => {
  const base =
    'http://127.0.0.1:8080/v1/projects/demo-truvo-projects/databases/(default)/documents/projects/';
  const ids = [
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '33333333-3333-4333-8333-333333333333',
  ];
  const headers = { Authorization: 'Bearer owner' };
  const originals: { id: string; fields: unknown }[] = [];
  try {
    for (const id of ids) {
      const original = await (await request.get(base + id, { headers })).json();
      originals.push({ id, fields: original.fields });
      expect(
        (
          await request.patch(base + id + '?updateMask.fieldPaths=status', {
            headers,
            data: { fields: { status: { stringValue: 'draft' } } },
          })
        ).ok(),
      ).toBe(true);
    }
    await page.goto('/');
    await expect(page.locator('#work')).toHaveCount(0);
    await expect(page.locator('header a[href="#work"], footer a[href="#work"]')).toHaveCount(0);
    await expect(page.locator('#services')).toBeAttached();
    await expect(page.locator('#approach')).toBeAttached();
    await expect(page.locator('#contact')).toBeAttached();
  } finally {
    for (const original of originals)
      expect(
        (
          await request.patch(base + original.id, { headers, data: { fields: original.fields } })
        ).ok(),
      ).toBe(true);
  }
});

test('server content authorization rejects anonymous and forged identities without disclosing credentials', async ({
  request,
}) => {
  const anonymous = await request.get('/api/content/access');
  expect(anonymous.status()).toBe(401);
  expect(anonymous.headers()['cache-control']).toBe('private, no-store');
  const forged = await request.get('/api/content/access', {
    headers: {
      Authorization: 'Bearer not-a-valid-firebase-token',
      'X-Admin': 'true',
      'X-User-Id': 'maintainer',
    },
  });
  expect(forged.status()).toBe(401);
  expect(await forged.text()).not.toMatch(/Bearer|not-a-valid|maintainer|stack|apiKey/i);
});

test('the upload boundary rejects every file type without accepting content', async ({
  request,
}) => {
  for (const mimeType of ['image/png', 'image/jpeg', 'image/svg+xml', 'application/octet-stream']) {
    const response = await request.post('/api/content/uploads', {
      multipart: {
        file: { name: 'test-only-file', mimeType, buffer: Buffer.from('test-only-content') },
      },
    });
    expect(response.status()).toBe(403);
    expect(response.headers()['cache-control']).toBe('no-store');
    expect(await response.text()).toContain('uploads are disabled');
  }
});
