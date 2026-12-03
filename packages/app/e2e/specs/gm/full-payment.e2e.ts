import { BOOKING_ID, CALLBACK_URL, PSP_URL, redirectResult, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import {
  acceptTerms,
  chooseProvider,
  chooseSchedule,
  openPayment,
  payWithPaypal,
  submitButton,
} from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

test.describe('Payment in full', () => {
  test(
    'pays a GM booking in full and redirects to the PSP',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page);

      await expect(
        page.getByRole('heading', { name: 'Choose the payment schedule' }),
      ).toBeVisible();
      await chooseSchedule(page, 'Pay in full today');
      await chooseProvider(page, 'Pay with PayPal');
      await acceptTerms(page);
      await captureForDocs(page, {
        screen: 'screen-page-paiement',
        view: 'formulaire',
        zones: {
          back: page.getByRole('link', { name: 'Back' }),
          stay: blockOf(page, page.getByText('Your stay at:')),
          summary: blockOf(page, page.getByText(/^Reference /), page.getByText(/^From /)),
          schedules: blockOf(
            page,
            page.getByText('Pay in full today', { exact: true }),
            page.getByText('Pay in 2x', { exact: true }),
          ),
          providers: page.getByRole('radiogroup'),
          terms: page.getByText(/^I acknowledge that confirming my booking/),
          submit: submitButton(page),
        },
      });
      await submitButton(page).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect(pspNavigations[0]).toMatchObject({ method: 'GET' });
      expect(pspNavigations[0].url.toString()).toBe(PSP_URL);

      const redirect = await api.firstCall('/rest/payment_redirect', 'POST');
      expect(redirect.body).toMatchObject({
        type: 'booking',
        id: BOOKING_ID,
        customer_id: '123456789',
        provider_id: 'MHIPAYPP',
        amount: '2000',
        currency: 'EUR',
        action: 'PAYMENT_OPTION',
        callback_url: CALLBACK_URL,
      });
      expect(redirect.headers).toMatchObject({
        'x-issuer-type': 'GM',
        'x-api-key': 'e2e.gm-ca.api-key',
        authorization: 'Bearer e2e-access-token',
      });
    },
  );

  test('follows a POST redirect with the PSP form fields', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(
      route.redirect(
        reply(redirectResult({ method: 'POST', body: 'token=e2e-psp-token&lang=fr' })),
      ),
    );
    await openPayment(page);

    await chooseSchedule(page, 'Pay in full today');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(pspNavigations[0].method).toBe('POST');
    expect(pspNavigations[0].url.toString()).toBe(PSP_URL);
    expect(Object.fromEntries(new URLSearchParams(pspNavigations[0].body ?? ''))).toEqual({
      token: 'e2e-psp-token',
      lang: 'fr',
    });
  });
});
