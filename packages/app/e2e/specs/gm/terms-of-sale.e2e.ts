import { expect, test } from '../../fixtures';
import { chooseProvider, chooseSchedule, openPayment, submitButton } from '../../support/app';

test.describe('Terms and conditions of sale', () => {
  test('the terms and conditions of sale must be accepted', async ({ page, api }) => {
    await openPayment(page);

    await chooseSchedule(page, 'Pay in full today');
    await chooseProvider(page, 'Pay with PayPal');
    await submitButton(page).click();

    await expect(page.getByText('Please accept the terms and conditions of sale')).toBeVisible();
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
  });
});
