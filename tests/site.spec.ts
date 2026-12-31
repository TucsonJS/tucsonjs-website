import { events } from '../src/data/site';
import { expect, test } from './fixtures';

// Icons in the Font Awesome kit (see .font-awesome.md). Any other name
// renders as an empty space.
const kitIcons = [
  'fa-sun-bright',
  'fa-moon-stars',
  'fa-map-location-dot',
  'fa-calendar-clock',
];

const dayMs = 24 * 60 * 60 * 1000;

test.describe('home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('shows its title and main sections', async ({ page }) => {
    await expect(page).toHaveTitle(/TucsonJS/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /TucsonJS is a home for web developers/
    );
    for (const id of ['top', 'about', 'conduct', 'community', 'sponsors']) {
      const section = page.locator(`section#${id}`);
      await expect(section).toBeVisible();
      await expect(
        section.getByRole('heading').or(section.locator('.name'))
      ).not.toHaveCount(0);
    }
    await expect(page.getByRole('contentinfo')).toContainText('TucsonJS');
  });

  test('loads every image', async ({ page }) => {
    const images = page.locator('img');
    await expect(images).not.toHaveCount(0);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveJSProperty('complete', true);
      await expect(image).not.toHaveJSProperty('naturalWidth', 0);
    }
  });

  test('has files behind its icon and sharing image', async ({
    page,
    request,
  }) => {
    const icon = await page.locator('link[rel="icon"]').getAttribute('href');
    const shareImage = await page
      .locator('meta[property="og:image"]')
      .getAttribute('content');
    for (const url of [icon!, new URL(shareImage!).pathname]) {
      const response = await request.get(url);
      expect(response.status(), url).toBe(200);
      expect(response.headers()['content-type'], url).toContain('image/');
    }
  });

  test('lists upcoming events and leaves out past ones', async ({ page }) => {
    const titles = page.locator('#next-event h2');
    // A day of slack each way, so the result doesn't depend on the time of day.
    for (const event of events) {
      const time = event.isoDate ? Date.parse(event.isoDate) : Infinity;
      if (time > Date.now() + dayMs) {
        await expect(titles.getByText(event.title)).toBeVisible();
      } else if (time < Date.now() - 2 * dayMs) {
        await expect(titles.getByText(event.title)).toHaveCount(0);
      }
    }
  });

  test('only uses icons that are in the Font Awesome kit', async ({ page }) => {
    const icons = page.locator('i[class*="fa-"]');
    await expect(icons).not.toHaveCount(0);
    for (const icon of await icons.all()) {
      const names = (await icon.getAttribute('class'))!
        .split(/\s+/)
        .filter((name) => name.startsWith('fa-') && name !== 'fa-duotone');
      expect(names).toHaveLength(1);
      expect(kitIcons).toContain(names[0]);
    }
  });

  test('has no broken internal links', async ({ page, request }) => {
    const hrefs = await page
      .locator('a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    expect(hrefs.length).toBeGreaterThan(0);

    for (const href of new Set(hrefs)) {
      expect(href, 'link without an address').toBeTruthy();
      if (href!.startsWith('#')) {
        await expect(
          page.locator(`[id="${href!.slice(1)}"]`),
          href!
        ).toHaveCount(1);
      } else if (href!.startsWith('/')) {
        expect((await request.get(href!)).status(), href!).toBe(200);
      } else {
        expect(href, 'outside links should use https').toMatch(/^https:\/\//);
      }
    }
  });

  test('header links scroll to their sections', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the header links are hidden on small screens');
    const links = page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link');
    await expect(links).not.toHaveCount(0);
    for (const link of await links.all()) {
      const hash = (await link.getAttribute('href'))!;
      await link.click();
      await expect(page).toHaveURL(`/${hash}`);
      await expect(page.locator(hash)).toBeInViewport();
    }
  });

  test('fits the screen width', async ({ page }) => {
    const overflow = await page
      .locator('html')
      .evaluate((html) => html.scrollWidth - html.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

for (const [start, other] of [
  ['light', 'dark'],
  ['dark', 'light'],
] as const) {
  test(`theme button switches from ${start} and is remembered`, async ({
    page,
  }) => {
    const body = page.locator('body');
    const backgrounds = {
      light: 'rgb(250, 247, 252)',
      dark: 'rgb(24, 14, 38)',
    };
    await page.emulateMedia({ colorScheme: start });
    await page.goto('/');
    await expect(body).toHaveCSS('background-color', backgrounds[start]);

    await page.getByRole('button', { name: 'Toggle dark mode' }).click();
    await expect(body).toHaveCSS('background-color', backgrounds[other]);

    await page.reload();
    await expect(body).toHaveCSS('background-color', backgrounds[other]);
  });
}

test.describe('missing pages', () => {
  test.use({ allowNotFound: true });

  test('show the 404 page with a way home', async ({ page }) => {
    const response = await page.goto('/no-such-page');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Page not found'
    );
    await page.getByRole('link', { name: 'Go to the home page' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('#about')).toBeVisible();
  });
});

test('sitemap lists the live pages and robots.txt points to it', async ({
  request,
}) => {
  const site = 'https://tucsonjs.club';
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${site}/sitemap-index.xml`);

  const locations = async (path: string) => {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const xml = await response.text();
    return [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  };

  const sitemaps = await locations('/sitemap-index.xml');
  expect(sitemaps).toEqual([`${site}/sitemap-0.xml`]);

  const pages = await locations('/sitemap-0.xml');
  expect(pages).toContain(`${site}/`);
  expect(pages.filter((page) => page.includes('404'))).toEqual([]);
  for (const page of pages) {
    const path = new URL(page).pathname;
    expect((await request.get(path)).status(), path).toBe(200);
  }
});
