import { paymentConfig, route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../../support/app';

test.describe('Payment (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test('pays the deposit', async ({ page, api, pspNavigations }) => {
    await openPayment(page);

    // The radio is visually hidden: click its label, as a user would.
    await page.getByText(/^I pay today, at no charge, a deposit of 500/).click();
    await expect(
      page.getByRole('radio', { name: /^I pay today, at no charge, a deposit of 500,00 €/ }),
    ).toBeChecked();
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      amount: '500',
    });
  });
});
