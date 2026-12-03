import { paymentConfig, route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../../support/app';

test.describe('Seller: contact choice (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test('GO: sends the payment link of the preselected provider by SMS', async ({
    page,
    api,
    pspNavigations,
  }) => {
    await openPayment(page, { issuer: 'go' });

    await expect(
      page.getByRole('heading', { name: 'How would you like to be contacted?' }),
    ).toBeVisible();
    // The radio is visually hidden: click its label, as a user would.
    await page.getByText('By SMS', { exact: true }).click();
    await expect(page.getByRole('radio', { name: 'By SMS' })).toBeChecked();
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      provider_id: 'EVOXPAY',
      template_id: '4',
      billing_details: { mobile_phone: '+33612345678' },
    });
  });
});
