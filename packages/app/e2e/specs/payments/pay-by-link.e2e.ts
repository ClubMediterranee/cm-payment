import { cardProvider, providersByIssuer, redirectProvider, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { acceptTerms, chooseSchedule, openPayment, submitButton } from '../../support/app';

/**
 * A provider with `requires_contact_choice` (pay by link): the seller chooses how the customer receives the payment
 * link (template 6 = email, 4 = SMS, 1 = phone call), prefilled from the customer profile.
 */
const payByLink = (category: 'CreditCard' | 'Paypal' = 'CreditCard') =>
  route.providers(
    providersByIssuer([
      category === 'CreditCard'
        ? cardProvider({ configuration: { requires_contact_choice: true } })
        : redirectProvider('LINK', 'Pay by card', {
            configuration: {
              display_type: 'redirect',
              settings: {},
              requires_contact_choice: true,
            },
          } as never),
    ]),
  );

test.describe('Pay by link: contact choice', () => {
  test('GO seller: sends the link by email by default, with the customer email', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(payByLink());
    await openPayment(page, { issuer: 'go' });
    await chooseSchedule(page, 'Pay in full today');

    await expect(page.getByRole('radio', { name: 'By Email' })).toBeChecked();
    await expect(page.getByRole('textbox', { name: 'Email address' })).toHaveValue(
      'jeanne.martin@example.test',
    );
    await expect(page.getByRole('radio', { name: 'By Phone' })).toHaveCount(0);
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      template_id: '6',
      billing_details: { email: 'jeanne.martin@example.test' },
    });
  });

  test('GO seller: sends the link by SMS', async ({ page, api, pspNavigations }) => {
    api.use(payByLink());
    await openPayment(page, { issuer: 'go' });
    await chooseSchedule(page, 'Pay in full today');

    await page.getByText('By SMS').click();
    await expect(page.getByRole('radio', { name: 'By SMS' })).toBeChecked();
    await expect(page.getByRole('textbox', { name: 'Mobile phone' })).toHaveValue('+33612345678');
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      template_id: '4',
      billing_details: { mobile_phone: '+33612345678' },
    });
  });

  test('on a call (reference in the URL), the card payment can be made by phone', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(payByLink());
    await openPayment(page, { issuer: 'go', params: { reference: 'CALL-1', uuid: 'e2e-uuid' } });
    await chooseSchedule(page, 'Pay in full today');

    await page.getByText('By Phone').click();
    await expect(page.getByRole('radio', { name: 'By Phone' })).toBeChecked();
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      template_id: '1',
      reference: 'CALL-1',
      uuid: 'e2e-uuid',
    });
  });

  test('the phone call is disabled for a provider other than a credit card', async ({
    page,
    api,
  }) => {
    api.use(payByLink('Paypal'));
    await openPayment(page, { issuer: 'go', params: { reference: 'CALL-1' } });
    await chooseSchedule(page, 'Pay in full today');

    await expect(page.getByRole('radio', { name: 'By Phone' })).toBeDisabled();
  });
});
