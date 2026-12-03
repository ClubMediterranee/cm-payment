import { GM_PROVIDERS, providersByIssuer, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { chooseSchedule, openPayment } from '../../support/app';

test.describe('Single provider', () => {
  test('a single provider is selected without a choice', async ({ page, api }) => {
    api.use(route.providers(providersByIssuer({ gm: [GM_PROVIDERS.alipay] })));
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');

    await expect(page.getByRole('radiogroup')).toHaveCount(0);
    await expect(page.getByText('Pay with Alipay')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go to our payment partner' })).toBeVisible();
  });
});
