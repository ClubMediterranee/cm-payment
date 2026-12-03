import {
  CARD_INSTALLMENTS,
  cardProvider,
  GM_PROVIDERS,
  providersByIssuer,
  route,
} from '../../data/api';
import { expect, test } from '../../fixtures';
import { acceptTerms, chooseSchedule, openPayment, submitButton } from '../../support/app';
import { captureForDocs, DOCS_TAG } from '../../support/docs';

/** A card provider with several `payment_conditions`: card type, then number of installments. */
test.describe('Card installments', () => {
  test.beforeEach(({ api }) => {
    api.use(
      route.providers(
        providersByIssuer({
          gm: [cardProvider({ payment_conditions: CARD_INSTALLMENTS }), GM_PROVIDERS.paypal],
        }),
      ),
    );
  });

  test(
    'pays in 3 installments with a Visa card',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page);
      await chooseSchedule(page, 'Pay in full today');
      await page.getByText('Pay by card').click();

      const installments = page.getByRole('combobox', { name: 'payment_condition_id' });
      await expect(installments).toBeDisabled();
      await page.getByRole('combobox', { name: 'payment_method_id' }).selectOption('Visa');
      await expect(installments).toBeEnabled();
      await installments.selectOption('visa-3x');
      await captureForDocs(page, {
        screen: 'screen-page-paiement-options',
        view: 'plusieurs-fois',
        zones: {
          'card-type': page.getByRole('combobox', { name: 'payment_method_id' }),
          installments,
        },
      });
      await acceptTerms(page);
      await submitButton(page).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        provider_id: 'CARD',
        payment_condition_id: 'visa-3x',
      });
    },
  );

  test('the number of installments must be chosen', async ({ page, api }) => {
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await page.getByText('Pay by card').click();

    await acceptTerms(page);
    await submitButton(page).click();

    await expect(page.getByRole('combobox', { name: 'payment_method_id' })).toBeVisible();
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
  });
});
