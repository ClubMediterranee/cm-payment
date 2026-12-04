import { route, SCHEDULES } from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { chooseSchedule, openPayment, payWithPaypal } from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

test.describe('Payment schedule choice', () => {
  test(
    'a single schedule is preselected',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      api.use(route.schedules(reply([SCHEDULES.full])));
      await openPayment(page);

      await expect(page.getByRole('radiogroup', { name: 'How do you want to pay?' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Choose the payment schedule' })).toHaveCount(
        0,
      );
      await expect(page.getByRole('button', { name: 'Select this option' })).toHaveCount(0);
      await captureForDocs(page, {
        screen: 'screen-page-paiement',
        view: 'echeancier-unique',
        zones: { providers: page.getByRole('radiogroup', { name: 'How do you want to pay?' }) },
      });
      await payWithPaypal(page);

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        amount: '2000',
      });
    },
  );

  test('the providers show up once a schedule is chosen', { tag: DOCS_TAG }, async ({ page }) => {
    await openPayment(page);

    await expect(page.getByRole('radiogroup', { name: 'How do you want to pay?' })).toBeHidden();
    await captureForDocs(page, {
      screen: 'screen-page-paiement-validations',
      view: 'echeancier-a-choisir',
      zones: {
        schedules: blockOf(
          page,
          page.getByText('Pay in full today', { exact: true }),
          page.getByText('Pay in 2x', { exact: true }),
        ),
      },
    });
    await chooseSchedule(page, 'Pay in full today');
    await expect(page.getByRole('radiogroup', { name: 'How do you want to pay?' })).toBeVisible();
  });
});
