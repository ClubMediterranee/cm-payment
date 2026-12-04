import { paymentConfig, GM_PROVIDERS, providersByIssuer, route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../../support/app';
import { captureForDocs, DOCS_TAG } from '../../../support/docs';

test.describe('Payment options (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test(
    'adds a donation and a comment (PAYMENT_RESA)',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      api.use(
        route.config(
          reply(paymentConfig('legacy', { is_donation_enabled: true, is_comments_enabled: true })),
        ),
        route.action(reply({ action: 'PAYMENT_RESA' })),
        route.providers(providersByIssuer({ gm: [GM_PROVIDERS.paypal] })),
      );
      await openPayment(page, { params: { action: 'PAYMENT_RESA' } });

      await expect(page.getByRole('radio', { name: 'Not this time!' })).toBeChecked();
      await page.getByText('20,00 €', { exact: true }).click();
      await expect(page.getByRole('radio', { name: '20,00 €', exact: true })).toBeChecked();
      await page.getByRole('textbox', { name: 'Enter your comments' }).fill('Late arrival');
      await acceptTerms(page);
      await submitButton(page).click();

      await expect(
        page.getByText('Please accept the terms and conditions of your donation'),
      ).toBeVisible();
      expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);

      await captureForDocs(page, {
        screen: 'screen-page-paiement-ancien-theme-options',
        view: 'don-commentaires',
        zones: {
          'donation-error': page.getByText(
            'Please accept the terms and conditions of your donation',
          ),
          comments: page.getByRole('textbox', { name: 'Enter your comments' }),
        },
      });
      await page.getByText('I accept the donation terms and conditions').click();
      await submitButton(page).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        donation_amount: 20,
        comments: 'Late arrival',
      });
    },
  );
});
