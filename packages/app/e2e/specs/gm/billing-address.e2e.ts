import { BOOKING_ID, cardProvider, GM_PROVIDERS, providersByIssuer, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { acceptTerms, chooseSchedule, openPayment, submitButton } from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

/** A credit card provider asking for the billing address (`billing_address_form`), the JSON schema of its country. */
test.describe('Billing address', () => {
  test.beforeEach(({ api }) => {
    api.use(
      route.providers(
        providersByIssuer({
          gm: [cardProvider({ billing_address_form: true }), GM_PROVIDERS.paypal],
        }),
      ),
    );
  });

  test(
    'fills the address with the main traveler and sends it to the payment',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page);
      await chooseSchedule(page, 'Pay in full today');
      await page.getByText('Pay by card').click();

      await expect(page.getByRole('heading', { name: 'Billing address' })).toBeVisible();
      expect(api.callsTo('/api/v3/schemas/billing/FR').length).toBeGreaterThan(0);
      expect(api.callsTo('/api/v2/customers/123456789/profile').length).toBeGreaterThan(0);

      await page.getByText('Same as main traveler').click();
      await expect(page.getByRole('textbox', { name: 'First Name' })).toHaveValue('Jeanne');
      await expect(page.getByRole('textbox', { name: 'Street' })).toHaveValue('1 rue de la Paix');
      await captureForDocs(page, {
        screen: 'screen-page-paiement-psp',
        view: 'adresse-facturation',
        zones: {
          'billing-address': blockOf(
            page,
            page.getByRole('heading', { name: 'Billing address' }),
            page.getByRole('textbox', { name: 'Street' }),
          ),
          'same-as-traveler': page.getByText('Same as main traveler'),
        },
      });

      await acceptTerms(page);
      await submitButton(page).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        id: BOOKING_ID,
        provider_id: 'CARD',
        billing_details: {
          first_name: 'Jeanne',
          last_name: 'Martin',
          address1: '1 rue de la Paix',
          locality: 'Paris',
          postal_code: '75002',
          country_code: 'FR',
        },
      });
    },
  );

  test(
    'the required fields must be filled before paying',
    { tag: DOCS_TAG },
    async ({ page, api }) => {
      await openPayment(page);
      await chooseSchedule(page, 'Pay in full today');
      await page.getByText('Pay by card').click();

      await page.getByRole('textbox', { name: 'First Name' }).fill('Jeanne');
      await acceptTerms(page);
      await submitButton(page).click();

      // No error text: the first empty required field is outlined in red and focused.
      await expect(page.getByRole('textbox', { name: 'Last Name' })).toBeFocused();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-validations',
        view: 'adresse-incomplete',
        zones: { 'billing-required': page.getByRole('textbox', { name: 'Last Name' }) },
      });
      expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
    },
  );

  test('changing the country loads the schema of the new country', async ({ page, api }) => {
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await page.getByText('Pay by card').click();

    await page.getByRole('combobox', { name: 'Country' }).selectOption('BE');

    await expect.poll(() => api.callsTo('/api/v3/schemas/billing/BE').length).toBeGreaterThan(0);
  });

  test('is not asked for a provider without billing address', async ({ page }) => {
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await page.getByText('Pay with PayPal').click();

    await expect(page.getByRole('radio', { name: 'Pay with PayPal' })).toBeChecked();
    await expect(page.getByRole('heading', { name: 'Billing address' })).toHaveCount(0);
  });
});
