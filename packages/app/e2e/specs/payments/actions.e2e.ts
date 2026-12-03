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

      expect(
        api
          .callsTo(`/rest/action_resolver/booking/${BOOKING_ID}`)[0]
          .url.searchParams.get('action'),
      ).toBe(action);
      for (const path of [
        `/rest/payment_providers/booking/${BOOKING_ID}`,
        `/rest/payment_schedules/booking/${BOOKING_ID}`,
      ]) {
        expect(api.callsTo(path)[0].url.searchParams.get('action')).toBe(action);
      }

      await chooseSchedule(page, 'Pay in full today');
      await payWithPaypal(page);

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({ action });
    });
  }

  test('without an action in the URL, the resolved action is used', async ({ page, api }) => {
    api.use(route.action(reply({ action: 'PAYMENT_SOLDE' })));
    await openPayment(page);

    expect(
      api.callsTo(`/rest/action_resolver/booking/${BOOKING_ID}`)[0].url.searchParams.has('action'),
    ).toBe(false);
    expect(
      api
        .callsTo(`/rest/payment_schedules/booking/${BOOKING_ID}`)[0]
        .url.searchParams.get('action'),
    ).toBe('PAYMENT_SOLDE');
  });
});
