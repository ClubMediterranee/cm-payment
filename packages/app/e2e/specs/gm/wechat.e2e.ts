import { providersByIssuer, redirectProvider, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { acceptTerms, chooseSchedule, openPayment } from '../../support/app';
import { captureForDocs, DOCS_TAG } from '../../support/docs';

/**
 * WeChat Pay (`M99BILLW`, `display_type: custom`): the payment returns a QR code to scan, then the app polls the
 * payment status and goes to the callback URL once the payment is no longer pending.
 */
const CALLBACK = 'https://psp.e2e.test/wechat/callback';

const status = (statutPaiement: string) =>
  reply({
    finalisePaymentResponse: {
      paiement: {
        statutPaiement,
        montantVersement: 2000,
        codeDevise: 'EUR',
        serveurId: 'M99BILLW',
      },
      dossier: { numeroDossier: '1234567' },
    },
  } as never);

test.describe('WeChat Pay', () => {
  test.beforeEach(({ api }) => {
    api.use(
      route.providers(
        providersByIssuer({
          gm: [
            redirectProvider('M99BILLW', 'Pay with WeChat', {
              category_payment_method: 'Wallet',
              configuration: {
                display_type: 'custom',
                settings: { qr_timeout_seconds: 300, poll_interval_seconds: 1 },
              },
            } as never),
          ],
        }),
      ),
      route.redirect(
        reply({
          redirect: { url: 'weixin://wxpay/bizpayurl?pr=e2e', method: 'GET' },
          payment: { paymentId: 'PAY-WECHAT-1', callbacks: { callback_url: CALLBACK } },
        }),
      ),
    );
  });

  test(
    'shows the QR code, waits for the payment and goes to the callback',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      let polls = 0;
      api.use(route.paymentStatus(() => (++polls < 2 ? status('PENDING') : status('OK'))));
      await openPayment(page);
      await chooseSchedule(page, 'Pay in full today');
      await acceptTerms(page);

      await expect(
        page.getByText('please scan the QR code with the WeChat Pay scanner'),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Continue' }).click();

      await expect(page.getByRole('img', { name: 'WeChat Pay QR code' })).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-psp',
        view: 'qr-wechat',
        zones: { qr: page.getByRole('img', { name: 'WeChat Pay QR code' }) },
      });
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        provider_id: 'M99BILLW',
      });

      await expect.poll(() => pspNavigations.length, { timeout: 15_000 }).toBe(1);
      expect(pspNavigations[0].url.toString()).toBe(CALLBACK);
      expect(polls).toBeGreaterThanOrEqual(2);
    },
  );

  test('stays on the QR code while the payment is pending', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(route.paymentStatus(status('PENDING')));
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await acceptTerms(page);
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByRole('img', { name: 'WeChat Pay QR code' })).toBeVisible();
    await expect
      .poll(() => api.callsTo('/api/v0/payments/PAY-WECHAT-1/status').length)
      .toBeGreaterThan(1);
    expect(pspNavigations).toEqual([]);
  });
});
