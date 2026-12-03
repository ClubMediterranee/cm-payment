import {
  oneyProvider,
  paymentConfig,
  PROVIDERS,
  providersByIssuer,
  PSP_URL,
  route,
} from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../support/app';

test.describe('Payment (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test('preselects the full amount and the first provider, then redirects to the PSP', async ({
    page,
    api,
    pspNavigations,
  }) => {
    await openPayment(page);

    await expect(page.getByRole('heading', { name: 'Payment', level: 1 })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Which payment method would you like to use?' }),
    ).toBeVisible();
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(pspNavigations[0].url.toString()).toBe(PSP_URL);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      amount: '2000',
      provider_id: 'PAYPAL',
    });
  });

  test('pays the deposit', async ({ page, api, pspNavigations }) => {
    await openPayment(page);

    await page
      .getByRole('radio', { name: /^I pay today, at no charge, a deposit of 500,00 €/ })
      .check({ force: true }); // visually hidden radio
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({ amount: '500' });
  });

  test('simulates the Oney instalments', async ({ page, api }) => {
    api.use(
      route.providers(providersByIssuer([PROVIDERS.paypal], [oneyProvider()])),
      route.simulation(
        reply({
          cost: 1234,
          instalments: [
            { number: 1, amount: 50612, date: '2027-11-01' },
            { number: 2, amount: 50311, date: '2027-12-01' },
            { number: 3, amount: 50311, date: '2028-01-01' },
          ],
        }),
      ),
    );
    await openPayment(page);

    await expect
      .poll(() => api.callsTo('/rest/payment_providers/EHIPAYBNPL/simulation').length)
      .toBeGreaterThan(0);
    const [simulation] = api.callsTo('/rest/payment_providers/EHIPAYBNPL/simulation');
    expect(simulation.url.searchParams.get('payment_amount')).toBe('2000');
  });
});
