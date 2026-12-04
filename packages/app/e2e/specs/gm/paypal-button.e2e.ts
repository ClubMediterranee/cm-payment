import { paymentConfig, providersByIssuer, redirectProvider, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { acceptTerms, chooseSchedule, openPayment, submitButton } from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

/**
 * The HiPay PayPal button (`is_paypal_button_enabled`) replaces the submit button once the form is valid. The HiPay
 * SDK is stubbed: its button calls `paymentAuthorized` with a fake PayPal order id.
 */
const HIPAY_SDK = 'https://hipay.e2e.test/sdk.js';
const HIPAY_STUB = `
window.HiPay = function () {
  return {
    create: function (type, options) {
      var handlers = {};
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'PayPal (stub)';
      button.onclick = function () { handlers.paymentAuthorized({ orderID: 'E2E-PAYPAL-ORDER' }); };
      document.getElementById(options.selector).appendChild(button);
      return { on: function (event, cb) { handlers[event] = cb; }, destroy: function () { button.remove(); } };
    },
  };
};`;

test.describe('HiPay PayPal button', () => {
  test.beforeEach(async ({ page, api }) => {
    await page.route(HIPAY_SDK, (route) =>
      route.fulfill({ contentType: 'application/javascript', body: HIPAY_STUB }),
    );
    api.use(
      route.config(reply(paymentConfig('current', { is_paypal_button_enabled: true }))),
      route.providers(
        providersByIssuer({
          gm: [
            redirectProvider('MHIPAYPP', 'Pay with PayPal', {
              configuration: { display_type: 'redirect', settings: { script_url: HIPAY_SDK } },
            } as never),
          ],
        }),
      ),
    );
  });

  test(
    'the submit button is disabled until the form is valid',
    { tag: DOCS_TAG },
    async ({ page }) => {
      await openPayment(page);
      await chooseSchedule(page, 'Pay in full today');

      await expect(submitButton(page)).toBeDisabled();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-validations',
        view: 'bouton-grise',
        zones: {
          providers: blockOf(page, page.getByRole('heading', { name: 'How do you want to pay?' })),
          'submit-disabled': submitButton(page),
        },
      });
      await expect(page.getByRole('button', { name: 'PayPal (stub)' })).toHaveCount(0);
    },
  );

  test(
    'pays with the PayPal order authorized in the button',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page);
      await chooseSchedule(page, 'Pay in full today');
      await acceptTerms(page);

      await expect(submitButton(page)).toHaveCount(0);
      await captureForDocs(page, {
        screen: 'screen-page-paiement-psp',
        view: 'bouton-paypal',
        zones: { 'paypal-button': page.getByRole('button', { name: 'PayPal (stub)' }) },
      });
      await page.getByRole('button', { name: 'PayPal (stub)' }).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        provider_id: 'MHIPAYPP',
        token: 'E2E-PAYPAL-ORDER',
      });
    },
  );
});
