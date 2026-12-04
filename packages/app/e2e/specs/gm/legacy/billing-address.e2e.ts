import { cardProvider, paymentConfig, providersByIssuer, route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../../support/docs';

test.describe('Payment options (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test(
    'prefills the billing address from the customer profile',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      api.use(
        route.providers(providersByIssuer({ gm: [cardProvider({ billing_address_form: true })] })),
      );
      await openPayment(page);

      await expect(page.getByRole('heading', { name: 'Billing address' })).toBeVisible();
      // The labels are not associated with the inputs: their accessible name is the field path.
      await expect(
        page.getByRole('textbox', { name: 'billing_details.attendee.first_name' }),
      ).toHaveValue('Jeanne');
      await captureForDocs(page, {
        screen: 'screen-page-paiement-ancien-theme-options',
        view: 'adresse-facturation',
        zones: {
          billing: blockOf(page, page.getByRole('heading', { name: 'Billing address' })),
        },
      });
      await acceptTerms(page);
      await submitButton(page).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        billing_details: {
          first_name: 'Jeanne',
          last_name: 'Martin',
          address1: '1 rue de la Paix',
          postal_code: '75002',
          country_code: 'FR',
        },
      });
    },
  );
});
