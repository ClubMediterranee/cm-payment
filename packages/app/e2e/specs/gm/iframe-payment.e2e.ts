import type { Page } from '@playwright/test';

import { providersByIssuer, redirectProvider, redirectResult, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { acceptTerms, chooseSchedule, openPayment, submitButton } from '../../support/app';
import { captureForDocs, DOCS_TAG } from '../../support/docs';

/**
 * A provider displayed in an iframe (`display_type: iframe`): the PSP page is loaded in the form and answers the app
 * through `postMessage`. The fake PSP page is served on the app origin, the only origin the SDK listens to.
 */
const PSP_IFRAME_PATH = '/__e2e__/psp-iframe';

const postFromPsp = (page: Page, message: Record<string, string>) =>
  page
    .getByTitle('payment-iframe')
    .contentFrame()
    .locator('body')
    .evaluate((_, data) => window.parent.postMessage(data, '*'), message);

test.describe('Payment in an iframe', () => {
  test.beforeEach(async ({ page, api, baseURL }) => {
    const pspIframeUrl = new URL(PSP_IFRAME_PATH, baseURL).toString();
    await page.route(`${pspIframeUrl}**`, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<h1>Fake PSP form</h1>' }),
    );
    api.use(
      route.providers(
        providersByIssuer({
          gm: [
            redirectProvider('IFRAMEPSP', 'Pay in the page', {
              category_payment_method: 'CreditCard',
              configuration: { display_type: 'iframe', settings: {} },
            } as never),
          ],
        }),
      ),
      route.redirect(reply(redirectResult({ url: pspIframeUrl }))),
    );
  });

  test(
    'loads the PSP form in the page once the form is valid, without a submit button',
    { tag: DOCS_TAG },
    async ({ page, api }) => {
      await openPayment(page);
      await chooseSchedule(page, 'Pay in full today');

      await expect(submitButton(page)).toHaveCount(0);
      expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);

      await acceptTerms(page);

      await expect(
        page.getByTitle('payment-iframe').contentFrame().getByRole('heading', {
          name: 'Fake PSP form',
        }),
      ).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-psp',
        view: 'paiement-iframe',
        zones: { 'psp-iframe': page.getByTitle('payment-iframe') },
      });
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        provider_id: 'IFRAMEPSP',
        amount: '2000',
      });
    },
  );

  test('the PSP redirect message navigates to the given page', async ({ page, pspNavigations }) => {
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await acceptTerms(page);
    await expect(page.getByTitle('payment-iframe')).toBeVisible();

    await postFromPsp(page, {
      type: 'CAPS_PAYMENT_REDIRECT',
      url: 'https://psp.e2e.test/3ds-done',
    });

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(pspNavigations[0].url.toString()).toBe('https://psp.e2e.test/3ds-done');
  });

  test('the PSP cancel message unchecks the terms and closes the PSP form', async ({ page }) => {
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await acceptTerms(page);
    await expect(page.getByTitle('payment-iframe')).toBeVisible();

    await postFromPsp(page, { type: 'CAPS_PAYMENT_REDIRECT_CANCEL' });

    await expect(page.getByRole('checkbox', { name: /I acknowledge/ })).not.toBeChecked();
    await expect(page.getByTitle('payment-iframe')).toHaveCount(0);
  });
});
