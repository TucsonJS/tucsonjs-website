import { test as base, expect } from '@playwright/test';

// Outside services the site is meant to load. They get an empty response, so
// tests never send analytics or depend on another site being up.
const stubbedHosts: Record<string, string> = {
  'analytics.innesapps.net': 'text/javascript',
  'kit.fontawesome.com': 'text/javascript',
  'fonts.googleapis.com': 'text/css',
};

interface Options {
  // Set for tests that load a missing page on purpose.
  allowNotFound: boolean;
}

export const test = base.extend<Options & { pageProblems: void }>({
  allowNotFound: [false, { option: true }],

  // Fails any test whose page logs an error, fails to load one of its own
  // files, or contacts a service that isn't listed above.
  pageProblems: [
    async ({ page, context, baseURL, allowNotFound }, use) => {
      const problems: string[] = [];
      const ownOrigin = new URL(baseURL!).origin;

      await context.route(
        (url) => url.origin !== ownOrigin,
        async (route) => {
          const { hostname } = new URL(route.request().url());
          const contentType = stubbedHosts[hostname];
          if (contentType) {
            await route.fulfill({
              contentType,
              headers: { 'access-control-allow-origin': '*' },
              body: '',
            });
          } else {
            problems.push(`Unexpected outside request: ${hostname}`);
            await route.abort();
          }
        }
      );

      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        if (message.type() !== 'error') return;
        if (allowNotFound && message.text().includes('404')) return;
        problems.push(`Console error: ${message.text()}`);
      });
      page.on('response', (response) => {
        if (response.status() < 400) return;
        if (allowNotFound && response.request().isNavigationRequest()) return;
        problems.push(`${response.status()} ${response.url()}`);
      });

      await use();
      expect(problems, 'problems while the page was open').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
