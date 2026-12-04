import {
  oneyProvider,
  paymentConfig,
  GM_PROVIDERS,
  providersByIssuer,
  route,
} from '../../../data/api';
import { expect, test } from '../../../fixtures';
import { reply } from '../../../mocks/api';
import { openPayment } from '../../../support/app';
import { captureForDocs, DOCS_TAG } from '../../../support/docs';

test.describe('Payment (legacy theme)', () => {
  test.beforeEach(({ api }) => {
    api.use(route.config(reply(paymentConfig('legacy'))));
  });

  test('simulates the Oney instalments', { tag: DOCS_TAG }, async ({ page, api }) => {
    api.use(
      route.providers(providersByIssuer({ gm: [GM_PROVIDERS.paypal] }, [oneyProvider()])),
      route.simulation(
        reply({
          cost: 1234,
          instalments: [
            { number: 1, amount: 50612, date: '2027-11-01' },
            { number: 2, amount: 50311, date: '2027-12-01' },
            { number: 3, amount: 50311, date: '2028-01-01' },
          ],
        }),
      ),
    );
    await openPayment(page);

    await expect
      .poll(() => api.callsTo('/rest/payment_providers/EHIPAYBNPL/simulation').length)
      .toBeGreaterThan(0);
    await captureForDocs(page, {
      screen: 'screen-page-paiement-ancien-theme-options',
      view: 'oney',
    });
    const simulation = await api.firstCall('/rest/payment_providers/EHIPAYBNPL/simulation');
    expect(simulation.url.searchParams.get('payment_amount')).toBe('2000');
  });
});
