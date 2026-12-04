import { paymentConfig, route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../../support/app';
import { captureForDocs, DOCS_TAG } from '../../../support/docs';

test.describe('Payment options (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test(
    'pays a free amount (PAYMENT_PARTIAL)',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      api.use(
        route.action(reply({ action: 'PAYMENT_PARTIAL' })),
        route.schedules(reply([{ amount: 1500, deadline: '20271031', currency: 'EUR' }])),
        route.overpayment(reply({ amount: 300 })),
      );
      await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

      await page.getByRole('spinbutton', { name: 'amount' }).fill('700');
      await captureForDocs(page, {
        screen: 'screen-page-paiement-ancien-theme',
        view: 'montant-libre',
        zones: { amount: page.getByRole('spinbutton', { name: 'amount' }) },
      });
      await acceptTerms(page);
      await submitButton(page).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        amount: '700',
        action: 'PAYMENT_PARTIAL',
      });
    },
  );
});
