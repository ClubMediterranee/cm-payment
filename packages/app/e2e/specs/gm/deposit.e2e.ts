import { expect, test } from '../../fixtures';
import { chooseSchedule, openPayment, payWithPaypal } from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

test.describe('Deposit and balance', () => {
  test(
    'pays a deposit and shows the balance schedule',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page);

      await expect(
        page.getByText('I pay a 500,00 € deposit today followed by 1 500,00 € on 31/10/2027'),
      ).toBeVisible();
      await chooseSchedule(page, 'Pay in 2x');
      await captureForDocs(page, {
        screen: 'screen-page-paiement',
        view: 'acompte',
        zones: {
          deposit: blockOf(
            page,
            page.getByText('Pay in 2x', { exact: true }),
            page.getByRole('button', { name: 'Selected option' }),
          ),
        },
      });
      await payWithPaypal(page);

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        amount: '500',
        provider_id: 'MHIPAYPP',
      });
    },
  );
});
