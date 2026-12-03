import {
  cardProvider,
  paymentConfig,
  GM_PROVIDERS,
  providersByIssuer,
  route,
} from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { chooseSchedule, openPayment, payWithPaypal } from '../../support/app';

test.describe('Comments', () => {
  test('with the comments feature on, the comment is sent with the payment', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(route.config(reply(paymentConfig('current', { is_comments_enabled: true }))));
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await page.getByText('Pay with PayPal').click();

    await page.getByRole('textbox', { name: 'Enter your comments' }).fill('Arrival late at night');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      comments: 'Arrival late at night',
    });
  });

  test('a provider requiring comments shows them without the feature', async ({ page, api }) => {
    api.use(
      route.providers(
        providersByIssuer({
          gm: [
            cardProvider({ configuration: { settings: { requires_comments: true } } }),
            GM_PROVIDERS.paypal,
          ],
        }),
      ),
    );
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');

    await page.getByText('Pay by card').click();
    await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible();
    await page.getByText('Pay with PayPal').click();
    await expect(page.getByRole('heading', { name: 'Comments' })).toHaveCount(0);
  });

  test('are hidden by default', async ({ page }) => {
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await page.getByText('Pay with PayPal').click();

    await expect(page.getByRole('radio', { name: 'Pay with PayPal' })).toBeChecked();
    await expect(page.getByRole('textbox', { name: 'Enter your comments' })).toHaveCount(0);
  });
});
