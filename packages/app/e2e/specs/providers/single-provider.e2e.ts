import { GM_PROVIDERS, providersByIssuer, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { chooseSchedule, openPayment } from '../../support/app';
import { captureForDocs, DOCS_TAG } from '../../support/docs';

test.describe('Single provider', () => {
  test(
    'a single provider is selected without a choice',
    { tag: DOCS_TAG },
    async ({ page, api }) => {
      api.use(route.providers(providersByIssuer({ gm: [GM_PROVIDERS.alipay] })));
      await openPayment(page);
      await chooseSchedule(page, 'Pay in full today');

      await expect(page.getByRole('radiogroup')).toHaveCount(0);
      await expect(page.getByText('Pay with Alipay')).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement',
        view: 'moyen-unique',
        zones: { provider: page.getByText('Pay with Alipay') },
      });
      await expect(page.getByRole('button', { name: 'Go to our payment partner' })).toBeVisible();
    },
  );
});
