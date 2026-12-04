import {
  oneyProvider,
  paymentConfig,
  GM_PROVIDERS,
  providersByIssuer,
  route,
} from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { chooseBnpl, chooseSchedule, openPayment, payWithPaypal } from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

/** The donation to the Club Med Foundation: feature `is_donation_enabled`, booking action `PAYMENT_RESA` only. */
test.describe('Donation', () => {
  const donationSwitch = (page: import('@playwright/test').Page) =>
    page.getByRole('switch', { name: 'Make a donation to the Friends of the Foundation' });

  test.beforeEach(({ api }) => {
    api.use(
      route.config(reply(paymentConfig('current', { is_donation_enabled: true }))),
      route.action(reply({ action: 'PAYMENT_RESA' })),
    );
  });

  test(
    'a preset donation is added to the payment',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page, { params: { action: 'PAYMENT_RESA' } });

      await donationSwitch(page).click();
      await page.getByRole('button', { name: '20 €' }).click();
      await page.getByText('I accept the terms and conditions of my donation').click();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-options',
        view: 'don',
        zones: {
          amounts: blockOf(
            page,
            page.getByRole('button', { name: '20 €' }),
            page.getByRole('button', { name: '50 €' }),
          ),
          'donation-terms': page.getByText('I accept the terms and conditions of my donation'),
        },
      });
      await page.getByRole('button', { name: 'Confirm' }).click();
      await expect(page.getByRole('button', { name: /^Remove -20/ })).toBeVisible();
      await chooseSchedule(page, 'Pay in full today');
      await payWithPaypal(page);

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        action: 'PAYMENT_RESA',
        amount: '2000',
        donation_amount: 20,
      });
    },
  );

  test('the donation terms must be accepted to confirm it', { tag: DOCS_TAG }, async ({ page }) => {
    await openPayment(page, { params: { action: 'PAYMENT_RESA' } });

    await donationSwitch(page).click();
    await page.getByRole('button', { name: '50 €' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();

    await expect(
      page.getByText('Please accept the terms and conditions of your donation'),
    ).toBeVisible();
    await captureForDocs(page, {
      screen: 'screen-page-paiement-validations',
      view: 'don-sans-conditions',
      zones: {
        'donation-error': page.getByText('Please accept the terms and conditions of your donation'),
      },
    });
  });

  test('no donation is sent when the switch stays off', async ({ page, api, pspNavigations }) => {
    await openPayment(page, { params: { action: 'PAYMENT_RESA' } });

    await expect(donationSwitch(page)).not.toBeChecked();
    await chooseSchedule(page, 'Pay in full today');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    const redirect = await api.firstCall('/rest/payment_redirect', 'POST');
    expect((redirect.body as { donation_amount?: number }).donation_amount).toBeFalsy();
  });

  test('is not offered for another action', async ({ page, api }) => {
    api.use(route.action(reply({ action: 'PAYMENT_SOLDE' })));
    await openPayment(page, { params: { action: 'PAYMENT_SOLDE' } });
    await chooseSchedule(page, 'Pay in full today');

    await expect(donationSwitch(page)).toHaveCount(0);
  });

  test('is removed when paying with a buy now, pay later provider', async ({ page, api }) => {
    api.use(route.providers(providersByIssuer({ gm: [GM_PROVIDERS.paypal] }, [oneyProvider()])));
    await openPayment(page, { params: { action: 'PAYMENT_RESA' } });

    await expect(donationSwitch(page)).toBeVisible();
    await chooseBnpl(page, 'Oney');
    await expect(donationSwitch(page)).toHaveCount(0);
  });
});
