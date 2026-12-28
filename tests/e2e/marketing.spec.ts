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
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Software that');
  await expect(page).toHaveTitle(/Truvo/);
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
  const service = page.getByLabel(/Service Interested In/i);
  await expect(service.locator('option')).toHaveText([
    'Business Automation',
    'Management Systems',
    'Software Development',
    'Website Development',
    'IT Solutions',
    'Other',
  ]);
  await service.selectOption('Management Systems');
  await page.getByLabel(/Project Details/i).fill('Stock and staff management system.');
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

test('hero actions open the booking flow and lead to services', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const hero = page.locator('#top');
  await expect(
    hero.getByRole('heading', { name: 'Software that makes your business run smoother.' }),
  ).toBeVisible();
  await hero.getByRole('link', { name: 'View services' }).click();
  await expect(page).toHaveURL(/#services$/);
  await expect(page.locator('#services')).toBeInViewport();
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await hero.getByRole('link', { name: 'BOOK A CALL' }).click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.getByText("Let's start with your email.")).toBeVisible();
});

test('services section presents the five IT services', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const services = page.locator('#services');
  await expect(services.getByRole('heading', { level: 3 })).toHaveText([
    'Business automation',
    'Management systems',
    'Software development',
    'Website development',
    'IT solutions',
  ]);
  await expect(page.getByText('CONNECTED CAPABILITIES')).toHaveCount(0);
  await expect(services.getByText('05 / 05')).toHaveCount(1);
  await services.getByRole('link', { name: 'BOOK A CALL' }).click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.getByText("Let's start with your email.")).toBeVisible();
});

test('reduced-motion visitors can read the services heading', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('#services .services-marker-heading').scrollIntoViewIfNeeded();
  for (const line of await page.locator('#services .services-marker-line').all())
    await expect(line).toHaveCSS('opacity', '1');
});

test('about section introduces Truvo as an IT company', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const about = page.locator('#about');
  await expect(
    about.getByRole('heading', { name: 'Technology that fits your business.' }),
  ).toBeVisible();
  await expect(about.getByRole('heading', { level: 3 })).toHaveText([
    'Problem first',
    'Simple to use',
    'Connected systems',
    'Clear progress',
  ]);
  await expect(about.getByText(/marketing/i)).toHaveCount(0);
});

test('navbar BOOK A CALL button opens the booking flow in #contact directly', async ({
  page,
}, info) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  if (info.project.name.startsWith('mobile')) {
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await expect(page.locator('.nav-mobile-cta')).toHaveAccessibleName('BOOK A CALL');
    await page.locator('.nav-mobile-cta').click();
  } else {
    await expect(page.locator('.header-cta')).toHaveAccessibleName('BOOK A CALL');
    await page.locator('.header-cta').click();
  }
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.getByText("Let's start with your email.")).toBeVisible();
});

test('footer and page metadata describe an IT company with real social links', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle('Website & Software Company in Jaffna, Sri Lanka | Truvo');
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
    await expect(page.locator(selector)).toHaveAttribute(
      'content',
      /IT company in Jaffna, Sri Lanka/,
    );
  }
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /truvo-share\.png$/,
  );
  const footer = page.locator('footer');
  await expect(footer.getByText(/Software, automation and websites/)).toBeVisible();
  await expect(footer.getByText(/marketing/i)).toHaveCount(0);
  await expect(footer.locator('a[href*="/login"]')).toHaveCount(0);
  await expect(footer.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
    'href',
    'https://www.facebook.com/people/Truvo/61597254118767/',
  );
  await expect(footer.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
    'href',
    'https://www.instagram.com/truvohq/',
  );
  await expect(footer.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/company/truvosolution',
  );
  await expect(footer.getByRole('link', { name: 'hello@truvosolutions.com' })).toHaveAttribute(
    'href',
    'mailto:hello@truvosolutions.com',
  );
  await expect(page.getByText(/truvosolution@gmail/i)).toHaveCount(0);
  await expect(page.locator('a[href*="truvosolution@gmail"]')).toHaveCount(0);
});

test('each service has its own page, linked from the homepage and back', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const links = page.locator('#services h3 a');
  await expect(links).toHaveCount(5);
  const paths = await links.evaluateAll((items) => items.map((item) => item.getAttribute('href')!));

  const buttons = page.locator('#services .service-card .icon-link');
  expect(
    await buttons.evaluateAll((items) => items.map((item) => item.getAttribute('href')!)),
  ).toEqual(paths);
  await buttons.nth(3).click();
  await expect(page).toHaveURL(/\/services\/website-development$/);

  const titles = new Set<string>();
  for (const path of paths) {
    expect((await page.goto(path, { waitUntil: 'domcontentloaded' }))?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    titles.add(await page.title());
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
  }
  expect(titles.size).toBe(5);

  await page.goto('/services/website-development');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Website development company in Jaffna, Sri Lanka',
  );
  await page.locator('footer').getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/#about$/);
  expect((await page.request.get('/services/unknown')).status()).toBe(404);
});

test('blog text is readable before any JavaScript runs', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/blog');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeVisible();
  for (const element of [heading.locator('span span').first(), page.getByText('Thinking About')]) {
    await expect(element).toHaveCSS('opacity', '1');
  }
  await context.close();
});

test('footer links to every service page from any page', async ({ page }) => {
  await page.goto('/blog', { waitUntil: 'domcontentloaded' });
  const links = page.getByRole('navigation', { name: 'Services', exact: true }).getByRole('link');
  await expect(links).toHaveCount(5);
  await links.filter({ hasText: 'Website development' }).click();
  await expect(page).toHaveURL(/\/services\/website-development$/);
  await expect(page.getByRole('heading', { name: 'How we work' })).toBeVisible();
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
  await expect(faq.getByText(/We understand how your business works today/i)).toBeVisible();
  await expect(faq.getByText(/marketing|social media|SEO/i)).toHaveCount(0);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('faq-section.png') });
});

test('work and reviews stay off the homepage until real content exists', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#services')).toBeVisible();
  await expect(page.locator('#work')).toHaveCount(0);
  await expect(page.locator('#reviews')).toHaveCount(0);
  await expect(page.getByText('YOUR NEXT CHAPTER STARTS HERE')).toHaveCount(0);
  await expect(page.locator('a[href$="#work"]')).toHaveCount(0);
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
    approach.getByRole('heading', { name: 'A clear path from problem to solution.' }),
  ).toBeVisible();
  await expect(page.locator('#primary-navigation a[href="#approach"]')).toHaveCount(0);
  await expect(page.locator('footer a[href="#approach"]')).toHaveCount(1);
  await expect(
    approach.getByRole('group', { name: 'Process stages' }).getByRole('button'),
  ).toHaveText([/Understand/i, /Plan/i, /Build/i, /Support/i]);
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
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Software that');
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
  await expect(page.locator('.hero-3d-fallback .hero-visual__core')).toContainText('SOFTWARE');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.locator('#approach').scrollIntoViewIfNeeded();
  await expect(page.locator('#approach')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('blog page renders Sanity-backed journal posts or empty state without errors', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/blog', { waitUntil: 'domcontentloaded' });
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: /Lately We've Been\s*Turning These Over/i,
    }),
  ).toBeVisible();
  await expect(page.getByText('Thinking About', { exact: true })).toBeVisible();
  await expect(page.getByText('Short thoughts and longer pieces.', { exact: true })).toBeVisible();

  const articleLinks = page.locator('section[aria-label="Featured articles"] a[href^="/blog/"]');
  const articleCount = await articleLinks.count();

  if (articleCount > 0) {
    const firstHref = await articleLinks.first().getAttribute('href');
    expect(firstHref).toMatch(/^\/blog\/.+/);
    await articleLinks.first().click();
    await expect(page).toHaveURL(/\/blog\/.+/);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await expect(page.locator('article p').nth(1)).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to TRUVO Journal/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath('blog-article.png') });
    await page.getByRole('link', { name: /Back to TRUVO Journal/i }).click();
    await expect(page).toHaveURL(/\/blog$/);
  } else {
    await expect(page.getByText(/No articles are published yet/i)).toBeVisible();
    // The topic filter appears only when there are topics to choose from
    await expect(page.getByRole('button', { name: /View all/i })).toHaveCount(0);
  }

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('blog.png') });
  expect(errors).toEqual([]);
});

test('metadata routes and missing pages return correct responses', async ({ request }) => {
  expect((await request.get('/robots.txt')).status()).toBe(200);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).not.toContain('<loc>/</loc>');
  expect((await request.get('/missing-page')).status()).toBe(404);
});

test('hero 3D fills behind the copy cleanly without blur on phones and lets a swipe scroll the page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const canvas = page.locator('.hero-3d-canvas canvas');
  await expect(canvas).toBeAttached({ timeout: 15_000 });
  const hero = await page.locator('#top').boundingBox();
  const copy = await page.locator('.hero-copy').boundingBox();
  const scene = await page.locator('.hero-3d-backdrop').boundingBox();
  expect(hero).not.toBeNull();
  expect(copy).not.toBeNull();
  expect(scene).not.toBeNull();
  expect(scene!.height).toBeGreaterThanOrEqual(hero!.height - 2);
  expect(copy!.y).toBeGreaterThanOrEqual(scene!.y);
  await expect(page.locator('.hero-3d-canvas')).toHaveCSS('filter', 'none');
  await expect(canvas).toHaveCSS('touch-action', 'pan-y');
});

test('legal pages open from the footer', async ({ page }) => {
  await page.goto('/');
  for (const [name, path] of [
    ['Privacy Policy', '/privacy-policy'],
    ['Terms and Conditions', '/terms-and-conditions'],
  ] as const) {
    await page.locator('footer').getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(/Truvo/);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

test('all core routes have zero horizontal overflow across mobile and tablet viewports', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const viewports = [320, 360, 375, 390, 414, 430, 480, 768];
  const routes = [
    '/',
    '/services/website-development',
    '/blog',
    '/privacy-policy',
    '/terms-and-conditions',
  ];

  for (const width of viewports) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of routes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `${route} overflowed at ${width}px`).toBeLessThanOrEqual(1);
    }
  }

  expect(errors).toEqual([]);
});
