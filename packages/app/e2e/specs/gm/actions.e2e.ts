import { BOOKING_ID, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { chooseSchedule, openPayment, payWithPaypal } from '../../support/app';

const ACTIONS = [
  'PAYMENT_CART',
  'PAYMENT_RESA',
  'PAYMENT_OPTION',
  'PAYMENT_SOLDE',
  'PAYMENT_UPGRADE_ROOM',
  'PAYMENT_SERVICES_IN_OPTION',
] as const;

test.describe('Actions', () => {
  for (const action of ACTIONS) {
    test(`${action}: forwards the action from the URL to every payment call`, async ({
      page,
      api,
      pspNavigations,
    }) => {
      api.use(route.action(reply({ action })));
      await openPayment(page, { params: { action } });

      const calls = await Promise.all(
        [
          `/rest/action_resolver/booking/${BOOKING_ID}`,
          `/rest/payment_providers/booking/${BOOKING_ID}`,
          `/rest/payment_schedules/booking/${BOOKING_ID}`,
        ].map((path) => api.firstCall(path)),
      );
      expect(calls.map((call) => call.url.searchParams.get('action'))).toEqual([
        action,
        action,
        action,
      ]);

      await chooseSchedule(page, 'Pay in full today');
      await payWithPaypal(page);

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        action,
      });
    });
  }

  test('without an action in the URL, the resolved action is used', async ({ page, api }) => {
    api.use(route.action(reply({ action: 'PAYMENT_SOLDE' })));
    await openPayment(page);

    expect(
      (await api.firstCall(`/rest/action_resolver/booking/${BOOKING_ID}`)).url.searchParams.has(
        'action',
      ),
    ).toBe(false);
    expect(
      (await api.firstCall(`/rest/payment_schedules/booking/${BOOKING_ID}`)).url.searchParams.get(
        'action',
      ),
    ).toBe('PAYMENT_SOLDE');
  });
});
