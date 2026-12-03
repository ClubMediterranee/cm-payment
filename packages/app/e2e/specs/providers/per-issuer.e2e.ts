import { manualProvider, providersByIssuer, route, GM_PROVIDERS } from '../../data/api';
import { expect, test } from '../../fixtures';
import { chooseProvider, chooseSchedule, openPayment, type Issuer } from '../../support/app';

/**
 * The catalogue depends on the issuer of the `x-issuer-type` header (the mock emulates `PaymentProvidersService`):
 * the GM pays on the PSP page (PayPal included) without contact choice; GO and PARTNERS send a payment link (VoxPay)
 * and always choose the contact, never PayPal. The app must send the right issuer and render exactly what it gets.
 */
const CASES: { issuer: Issuer; visible: string[]; contactChoice: boolean }[] = [
  { issuer: 'gm', visible: ['Pay with PayPal', 'Pay with Alipay'], contactChoice: false },
  {
    issuer: 'go',
    visible: ['Send a card payment link', 'Send a bank transfer link'],
    contactChoice: true,
  },
  {
    issuer: 'partners',
    visible: ['Send a card payment link', 'Send a bank transfer link'],
    contactChoice: true,
  },
];

test.describe('Providers per issuer', () => {
  for (const { issuer, visible, contactChoice } of CASES) {
    test(`${issuer.toUpperCase()}: shows its catalogue${contactChoice ? ' with the contact choice' : ''}`, async ({
      page,
      api,
    }) => {
      await openPayment(page, { issuer });
      await chooseSchedule(page, 'Pay in full today');

      const group = page.getByRole('radiogroup', { name: 'How do you want to pay?' });
      await expect(group.getByRole('radio')).toHaveCount(visible.length);
      for (const name of visible) await expect(group.getByRole('radio', { name })).toBeVisible();
      if (issuer !== 'gm') await expect(page.getByText('Pay with PayPal')).toHaveCount(0);

      await chooseProvider(page, visible[0]);
      await expect(page.getByRole('radio', { name: 'By Email' })).toHaveCount(
        contactChoice ? 1 : 0,
      );

      const call = await api.firstCall(/^\/rest\/payment_providers\/booking\//);
      expect(call.headers['x-issuer-type']).toBe(issuer.toUpperCase());
    });
  }

  test('GM: a manual provider (agency bank transfer) is never offered', async ({ page, api }) => {
    api.use(
      route.providers(
        providersByIssuer({
          gm: [
            ...Object.values(GM_PROVIDERS),
            manualProvider('WD', 'Pay by bank transfer at the agency'),
          ],
        }),
      ),
    );
    await openPayment(page, { issuer: 'gm' });
    await chooseSchedule(page, 'Pay in full today');

    const group = page.getByRole('radiogroup', { name: 'How do you want to pay?' });
    await expect(group.getByRole('radio')).toHaveCount(Object.keys(GM_PROVIDERS).length);
    await expect(page.getByText('Pay by bank transfer at the agency')).toHaveCount(0);
  });
});
