import { expect, test } from '../../fixtures';
import {
  acceptTerms,
  chooseProvider,
  chooseSchedule,
  openPayment,
  submitButton,
} from '../../support/app';

test.describe('GO seller', () => {
  test('GO: forwards the seller parameters to the payment', async ({
    page,
    api,
    pspNavigations,
  }) => {
    const seller = {
      callback_url_seller: 'https://seller.clubmed.e2e.test/callback',
      sales_network_id: 'OPERA_00_P2T',
      salesman_id: 'S-1',
      opportunity_id: 'OPP-1',
      seller_email: 'seller@example.test',
    };
    await openPayment(page, { issuer: 'go', params: seller });

    await chooseSchedule(page, 'Pay in full today');
    await chooseProvider(page, 'Pay by bank transfer');
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      customer_id: '987654321',
      provider_id: 'TRANSFER',
      connection_type: 'Manual',
      ...seller,
    });
  });
});
