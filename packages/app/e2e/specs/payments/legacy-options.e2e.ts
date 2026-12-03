import {
  cardProvider,
  paymentConfig,
  PROPOSAL_ID,
  PROVIDERS,
  providersByIssuer,
  route,
} from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../support/app';

/** The optional blocks of the legacy theme (one page, no step): same rules as the current theme. */
test.describe('Payment options (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test('pays a free amount (PAYMENT_PARTIAL)', async ({ page, api, pspNavigations }) => {
    api.use(
      route.action(reply({ action: 'PAYMENT_PARTIAL' })),
      route.schedules(reply([{ amount: 1500, deadline: '20271031', currency: 'EUR' }])),
      route.overpayment(reply({ amount: 300 })),
    );
    await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

    await page.getByRole('spinbutton', { name: 'amount' }).fill('700');
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      amount: '700',
      action: 'PAYMENT_PARTIAL',
    });
  });

  test('pays a GM proposal', async ({ page, api, pspNavigations }) => {
    await openPayment(page, { type: 'proposal' });

    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      type: 'proposal',
      id: PROPOSAL_ID,
    });
  });

  test('prefills the billing address from the customer profile', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(route.providers(providersByIssuer([cardProvider({ billing_address_form: true })])));
    await openPayment(page);

    await expect(page.getByRole('heading', { name: 'Billing address' })).toBeVisible();
    // The labels are not associated with the inputs: their accessible name is the field path.
    await expect(
      page.getByRole('textbox', { name: 'billing_details.attendee.first_name' }),
    ).toHaveValue('Jeanne');
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      billing_details: {
        first_name: 'Jeanne',
        last_name: 'Martin',
        address1: '1 rue de la Paix',
        postal_code: '75002',
        country_code: 'FR',
      },
    });
  });

  test('GO seller: sends the payment link by SMS', async ({ page, api, pspNavigations }) => {
    api.use(
      route.providers(
        providersByIssuer([cardProvider({ configuration: { requires_contact_choice: true } })]),
      ),
    );
    await openPayment(page, { issuer: 'go' });

    await expect(
      page.getByRole('heading', { name: 'How would you like to be contacted?' }),
    ).toBeVisible();
    await page.getByRole('radio', { name: 'By SMS' }).check({ force: true }); // visually hidden radio
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      template_id: '4',
      billing_details: { mobile_phone: '+33612345678' },
    });
  });

  test('adds a donation and a comment (PAYMENT_RESA)', async ({ page, api, pspNavigations }) => {
    api.use(
      route.config(
        reply(paymentConfig('legacy', { is_donation_enabled: true, is_comments_enabled: true })),
      ),
      route.action(reply({ action: 'PAYMENT_RESA' })),
      route.providers(providersByIssuer([PROVIDERS.paypal])),
    );
    await openPayment(page, { params: { action: 'PAYMENT_RESA' } });

    await expect(page.getByRole('radio', { name: 'Not this time!' })).toBeChecked();
    await page.getByRole('radio', { name: '20,00 €' }).check({ force: true });
    await page.getByRole('textbox', { name: 'Enter your comments' }).fill('Late arrival');
    await acceptTerms(page);
    await submitButton(page).click();

    await expect(
      page.getByText('Please accept the terms and conditions of your donation'),
    ).toBeVisible();
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);

    await page.getByText('I accept the donation terms and conditions').click();
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      donation_amount: 20,
      comments: 'Late arrival',
    });
  });

  test('without a theme in the configuration, the legacy theme is used', async ({ page, api }) => {
    api.use(route.config(reply({ feature_flips: {}, settings: {} })));
    await openPayment(page);

    await expect(
      page.getByRole('heading', { name: 'Which payment method would you like to use?' }),
    ).toBeVisible();
  });
});
