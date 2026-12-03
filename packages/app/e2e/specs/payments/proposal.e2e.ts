import { PROPOSAL_ID } from '../../data/api';
import { expect, test } from '../../fixtures';
import { chooseSchedule, openPayment, payWithPaypal } from '../../support/app';

test.describe('Proposal', () => {
  test('pays a GM proposal', async ({ page, api, pspNavigations }) => {
    await openPayment(page, { type: 'proposal' });

    await chooseSchedule(page, 'Pay in full today');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      type: 'proposal',
      id: PROPOSAL_ID,
    });
  });
});
