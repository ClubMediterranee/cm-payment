import { expect, test } from '../../fixtures';
import { chooseSchedule, openPayment, payWithPaypal } from '../../support/app';

test.describe('PARTNERS: salesman from the id_token', () => {
  test.use({ idpOptions: { profiles: { GO: { sub: 'partner-1', salesman_id: 'S-42' } } } });

  test('uses the salesman_id claim when the URL has none', async ({
    page,
    api,
    pspNavigations,
  }) => {
    await openPayment(page, { issuer: 'partners' });

    await chooseSchedule(page, 'Pay in full today');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      salesman_id: 'S-42',
    });
  });
});
