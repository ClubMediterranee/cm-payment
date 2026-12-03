import { route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { chooseSchedule, openPayment } from '../../support/app';
import { captureForDocs, DOCS_TAG } from '../../support/docs';

test.describe('No eligible provider', () => {
  test('no eligible provider leaves no way to pay', { tag: DOCS_TAG }, async ({ page, api }) => {
    api.use(route.providers(reply({ payment_providers: [], buy_now_pay_later_providers: [] })));
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');

    await captureForDocs(page, { screen: 'screen-page-paiement', view: 'aucun-moyen' });
    await expect(page.getByRole('radio')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Go to our payment partner' })).toHaveCount(0);
  });
});
