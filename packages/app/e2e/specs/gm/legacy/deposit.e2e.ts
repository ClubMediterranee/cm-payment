import { paymentConfig, route } from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../../support/app';
import { captureForDocs, DOCS_TAG } from '../../../support/docs';

test.describe('Payment (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test('pays the deposit', { tag: DOCS_TAG }, async ({ page, api, pspNavigations }) => {
    await openPayment(page);

    // The radio is visually hidden: click its label, as a user would.
    await page.getByText(/^I pay today, at no charge, a deposit of 500/).click();
    await expect(
      page.getByRole('radio', { name: /^I pay today, at no charge, a deposit of 500,00 €/ }),
    ).toBeChecked();
    await captureForDocs(page, {
      screen: 'screen-page-paiement-ancien-theme',
      view: 'acompte',
      zones: {
        deposit: page.getByRole('radio', {
          name: /^I pay today, at no charge, a deposit of 500,00 €/,
        }),
      },
    });
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      amount: '500',
    });
  });
});
