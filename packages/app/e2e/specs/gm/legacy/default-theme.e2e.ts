import { route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { openPayment } from '../../../support/app';

test.describe('Payment options (legacy theme)', () => {
  test('without a theme in the configuration, the legacy theme is used', async ({ page, api }) => {
    api.use(route.config(reply({ feature_flips: {}, settings: {} })));
    await openPayment(page);

    await expect(
      page.getByRole('heading', { name: 'Which payment method would you like to use?' }),
    ).toBeVisible();
  });
});
