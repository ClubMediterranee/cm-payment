import { oneyProvider, GM_PROVIDERS, providersByIssuer, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { acceptTerms, chooseBnpl, openPayment, submitButton } from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

test.describe('Buy now, pay later', () => {
  test(
    'offers Oney when the amount is within its limit and pays with it',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      api.use(route.providers(providersByIssuer({ gm: [GM_PROVIDERS.paypal] }, [oneyProvider()])));
      await openPayment(page);

      await chooseBnpl(page, 'Oney');
      await expect(page.getByRole('radiogroup', { name: 'How do you want to pay?' })).toBeHidden();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-options',
        view: 'oney',
        zones: {
          bnpl: blockOf(page, page.getByRole('button', { name: 'More information: Oney' })),
        },
      });
      await acceptTerms(page);
      await submitButton(page).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        provider_id: 'EHIPAYBNPL',
        category_payment_method: 'BuyNowPayLater',
      });
    },
  );

  test('hides Oney above its maximum amount', async ({ page, api }) => {
    api.use(
      route.providers(providersByIssuer({ gm: [GM_PROVIDERS.paypal] }, [oneyProvider(1000)])),
    );
    await openPayment(page);

    await expect(page.getByText('Pay in full today')).toBeVisible();
    await expect(page.getByRole('button', { name: 'More information: Oney' })).toHaveCount(0);
  });
});
