import { test as base, expect } from '@playwright/test';

import { defaultRoutes, E2E_NOW } from './data/api';
import { ApiMock } from './mocks/api';
import { type IdpOptions, type IdpRecorder, mockIdp } from './mocks/oidc';

const isAllowedHost = (url: URL) =>
  url.hostname === 'localhost' || url.hostname.endsWith('.e2e.test');

type Fixtures = {
  /** Options of the fake identity providers, set with `test.use({ idpOptions })`. */
  idpOptions: IdpOptions;
  idp: IdpRecorder;
  api: ApiMock;
  /** Navigations to the fake PSP host (`psp.e2e.test`), recorded then aborted. */
  pspNavigations: { method: string; url: URL; body: string | null }[];
};

export const test = base.extend<Fixtures>({
  idpOptions: [{}, { option: true }],

  // Registered first, so the more specific routes below take precedence (Playwright runs the last route first).
  context: async ({ context }, use) => {
    await context.route(
      (url) => !isAllowedHost(url),
      (route) => route.abort('blockedbyclient'),
    );
    await use(context);
  },

  pspNavigations: async ({ context }, use) => {
    const navigations: Fixtures['pspNavigations'] = [];
    await context.route('https://psp.e2e.test/**', (route) => {
      const request = route.request();
      navigations.push({
        method: request.method(),
        url: new URL(request.url()),
        body: request.postData(),
      });
      return route.abort('blockedbyclient');
    });
    await use(navigations);
  },

  idp: async ({ context, idpOptions }, use) => {
    await use(await mockIdp(context, idpOptions));
  },

  api: [
    async ({ page, idp: _idp, pspNavigations: _psp }, use) => {
      // The stays and schedules are in 2027: the browser date is fixed before them. Timers still run (SDK retries,
      // WeChat polling), only `Date` is frozen.
      await page.clock.setFixedTime(E2E_NOW);
      const api = new ApiMock(defaultRoutes());
      await api.install(page);
      await use(api);
      api.dispose();
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      expect(api.unmocked, 'API calls without a mock').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
