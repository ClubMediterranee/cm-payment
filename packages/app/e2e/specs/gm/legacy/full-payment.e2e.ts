import { paymentConfig, PSP_URL, route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../../support/app';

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
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      amount: '2000',
      provider_id: 'MHIPAYPP',
    });
  });
});
