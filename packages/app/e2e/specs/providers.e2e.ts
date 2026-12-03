import { PROVIDERS, providersByIssuer, route } from '../data/api';
import { expect, test } from '../fixtures';
import { reply } from '../mocks/api';
import { chooseSchedule, openPayment, type Issuer } from '../support/app';

/**
 * The eligible providers are computed by the server from the `x-issuer-type` header (the mock emulates its rule:
 * manual providers for sellers only); the app must send the right issuer and render exactly what it gets.
 */
const CASES: { issuer: Issuer; visible: string[]; hidden: string[] }[] = [
  {
    issuer: 'gm',
    visible: ['Pay with PayPal', 'Pay with Alipay'],
    hidden: ['Pay by bank transfer'],
  },
  {
    issuer: 'go',
    visible: ['Pay with PayPal', 'Pay with Alipay', 'Pay by bank transfer'],
    hidden: [],
  },
  {
    issuer: 'partners',
    visible: ['Pay with PayPal', 'Pay with Alipay', 'Pay by bank transfer'],
    hidden: [],
  },
];

test.describe('Providers per issuer', () => {
  for (const { issuer, visible, hidden } of CASES) {
    test(`${issuer.toUpperCase()}: shows ${visible.length} providers`, async ({ page, api }) => {
      await openPayment(page, { issuer });
      await chooseSchedule(page, 'Pay in full today');

      const group = page.getByRole('radiogroup', { name: 'How do you want to pay?' });
      await expect(group.getByRole('radio')).toHaveCount(visible.length);
      for (const name of visible) await expect(group.getByRole('radio', { name })).toBeVisible();
      for (const name of hidden) await expect(page.getByText(name)).toHaveCount(0);

      const [call] = api.callsTo(/^\/rest\/payment_providers\/booking\//);
      expect(call.headers['x-issuer-type']).toBe(issuer.toUpperCase());
    });
  }

  test('a single provider is selected without a choice', async ({ page, api }) => {
    api.use(route.providers(providersByIssuer([PROVIDERS.alipay])));
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');

    await expect(page.getByRole('radiogroup')).toHaveCount(0);
    await expect(page.getByText('Pay with Alipay')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go to our payment partner' })).toBeVisible();
  });

  test('no eligible provider leaves no way to pay', async ({ page, api }) => {
    api.use(route.providers(reply({ payment_providers: [], buy_now_pay_later_providers: [] })));
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');

    await expect(page.getByRole('radio')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Go to our payment partner' })).toHaveCount(0);
  });
});
