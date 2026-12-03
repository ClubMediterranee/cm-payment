import { paymentConfig, PROPOSAL_ID, route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../../support/app';

test.describe('Payment options (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test('pays a GM proposal', async ({ page, api, pspNavigations }) => {
    await openPayment(page, { type: 'proposal' });

    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      type: 'proposal',
      id: PROPOSAL_ID,
    });
  });
});
