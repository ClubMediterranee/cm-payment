import { expect, test } from '../../fixtures';
import { chooseProvider, chooseSchedule, openPayment, payAsSeller } from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

test.describe('PARTNERS seller', () => {
  test.use({ idpOptions: { profiles: { GO: { sub: 'partner-1', salesman_id: 'S-42' } } } });

  test(
    'uses the salesman_id claim when the URL has none',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page, { issuer: 'partners' });

      await chooseSchedule(page, 'Pay in full today');
      await chooseProvider(page, 'Send a card payment link');
      await captureForDocs(page, {
        screen: 'screen-page-paiement-vendeur',
        view: 'partners',
        zones: {
          stay: blockOf(page, page.getByText('Your stay at:')),
          providers: page.getByRole('radiogroup', { name: 'How do you want to pay?' }),
        },
      });
      await payAsSeller(page, 'Send a card payment link', 'By SMS');

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        provider_id: 'EVOXPAY',
        template_id: '4',
        salesman_id: 'S-42',
      });
    },
  );
});
