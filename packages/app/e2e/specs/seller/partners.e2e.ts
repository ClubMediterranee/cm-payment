import { expect, test } from '../../fixtures';
import { chooseSchedule, openPayment, payAsSeller } from '../../support/app';

test.describe('PARTNERS seller', () => {
  test.use({ idpOptions: { profiles: { GO: { sub: 'partner-1', salesman_id: 'S-42' } } } });

  test('uses the salesman_id claim when the URL has none', async ({
    page,
    api,
    pspNavigations,
  }) => {
    await openPayment(page, { issuer: 'partners' });

    await chooseSchedule(page, 'Pay in full today');
    await payAsSeller(page, 'Send a card payment link', 'By SMS');

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      provider_id: 'EVOXPAY',
      template_id: '4',
      salesman_id: 'S-42',
    });
  });
});
