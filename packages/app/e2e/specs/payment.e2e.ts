import type { Page } from '@playwright/test';

import {
  BOOKING_ID,
  CALLBACK_URL,
  oneyProvider,
  PROPOSAL_ID,
  PROVIDERS,
  providersByIssuer,
  PSP_URL,
  redirectResult,
  route,
  SCHEDULES,
} from '../data/api';
import { expect, test } from '../fixtures';
import { reply } from '../mocks/api';
import {
  acceptTerms,
  chooseBnpl,
  chooseProvider,
  chooseSchedule,
  openPayment,
  submitButton,
} from '../support/app';

const ACTIONS = [
  'PAYMENT_CART',
  'PAYMENT_RESA',
  'PAYMENT_OPTION',
  'PAYMENT_SOLDE',
  'PAYMENT_UPGRADE_ROOM',
  'PAYMENT_SERVICES_IN_OPTION',
] as const;

const payWithPaypal = async (page: Page) => {
  await chooseProvider(page, 'Pay with PayPal');
  await acceptTerms(page);
  await submitButton(page).click();
};

test.describe('Payment (current theme)', () => {
  test('pays a GM booking in full and redirects to the PSP', async ({
    page,
    api,
    pspNavigations,
  }) => {
    await openPayment(page);

    await expect(page.getByRole('heading', { name: 'Choose the payment schedule' })).toBeVisible();
    await chooseSchedule(page, 'Pay in full today');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(pspNavigations[0]).toMatchObject({ method: 'GET' });
    expect(pspNavigations[0].url.toString()).toBe(PSP_URL);

    const [redirect] = api.callsTo('/rest/payment_redirect', 'POST');
    expect(redirect.body).toMatchObject({
      type: 'booking',
      id: BOOKING_ID,
      customer_id: '123456789',
      provider_id: 'PAYPAL',
      amount: '2000',
      currency: 'EUR',
      action: 'PAYMENT_OPTION',
      callback_url: CALLBACK_URL,
    });
    expect(redirect.headers).toMatchObject({
      'x-issuer-type': 'GM',
      'x-api-key': 'e2e.gm-ca.api-key',
      authorization: 'Bearer e2e-access-token',
    });
  });

  test('pays a deposit and shows the balance schedule', async ({ page, api, pspNavigations }) => {
    await openPayment(page);

    await expect(
      page.getByText('I pay a 500,00 € deposit today followed by 1 500,00 € on 31/10/2027'),
    ).toBeVisible();
    await chooseSchedule(page, 'Pay in 2x');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      amount: '500',
      provider_id: 'PAYPAL',
    });
  });

  test('a single schedule is preselected', async ({ page, api, pspNavigations }) => {
    api.use(route.schedules(reply([SCHEDULES.full])));
    await openPayment(page);

    await expect(page.getByRole('heading', { name: 'Choose the payment schedule' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Select this option' })).toHaveCount(0);
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({ amount: '2000' });
  });

  test('the providers show up once a schedule is chosen', async ({ page }) => {
    await openPayment(page);

    await expect(page.getByRole('radiogroup', { name: 'How do you want to pay?' })).toBeHidden();
    await chooseSchedule(page, 'Pay in full today');
    await expect(page.getByRole('radiogroup', { name: 'How do you want to pay?' })).toBeVisible();
  });

  test('the terms and conditions of sale must be accepted', async ({ page, api }) => {
    await openPayment(page);

    await chooseSchedule(page, 'Pay in full today');
    await chooseProvider(page, 'Pay with PayPal');
    await submitButton(page).click();

    await expect(page.getByText('Please accept the terms and conditions of sale')).toBeVisible();
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
  });

  test('follows a POST redirect with the PSP form fields', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(
      route.redirect(
        reply(redirectResult({ method: 'POST', body: 'token=e2e-psp-token&lang=fr' })),
      ),
    );
    await openPayment(page);

    await chooseSchedule(page, 'Pay in full today');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(pspNavigations[0].method).toBe('POST');
    expect(pspNavigations[0].url.toString()).toBe(PSP_URL);
    expect(Object.fromEntries(new URLSearchParams(pspNavigations[0].body ?? ''))).toEqual({
      token: 'e2e-psp-token',
      lang: 'fr',
    });
  });

  test('pays a GM proposal', async ({ page, api, pspNavigations }) => {
    await openPayment(page, { type: 'proposal' });

    await chooseSchedule(page, 'Pay in full today');
    await payWithPaypal(page);

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      type: 'proposal',
      id: PROPOSAL_ID,
    });
  });
});

test.describe('Actions', () => {
  for (const action of ACTIONS) {
    test(`${action}: forwards the action from the URL to every payment call`, async ({
      page,
      api,
      pspNavigations,
    }) => {
      api.use(route.action(reply({ action })));
      await openPayment(page, { params: { action } });

      expect(
        api
          .callsTo(`/rest/action_resolver/booking/${BOOKING_ID}`)[0]
          .url.searchParams.get('action'),
      ).toBe(action);
      for (const path of [
        `/rest/payment_providers/booking/${BOOKING_ID}`,
        `/rest/payment_schedules/booking/${BOOKING_ID}`,
      ]) {
        expect(api.callsTo(path)[0].url.searchParams.get('action')).toBe(action);
      }

      await chooseSchedule(page, 'Pay in full today');
      await payWithPaypal(page);

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({ action });
    });
  }

  test('without an action in the URL, the resolved action is used', async ({ page, api }) => {
    api.use(route.action(reply({ action: 'PAYMENT_SOLDE' })));
    await openPayment(page);

    expect(
      api.callsTo(`/rest/action_resolver/booking/${BOOKING_ID}`)[0].url.searchParams.has('action'),
    ).toBe(false);
    expect(
      api
        .callsTo(`/rest/payment_schedules/booking/${BOOKING_ID}`)[0]
        .url.searchParams.get('action'),
    ).toBe('PAYMENT_SOLDE');
  });
});

test.describe('PAYMENT_PARTIAL: free amount', () => {
  test.beforeEach(({ api }) => {
    api.use(
      route.action(reply({ action: 'PAYMENT_PARTIAL' })),
      route.schedules(reply([{ amount: 1500, deadline: '20271031', currency: 'EUR' }])),
      route.overpayment(reply({ amount: 300 })),
      route.providers(providersByIssuer([PROVIDERS.paypal])),
    );
  });

  // The visible label "Amount desired by the client" is not associated with the input: its accessible name is "amount".
  const amountField = (page: Page) => page.getByRole('spinbutton', { name: 'amount' });

  test('pays the amount typed by the customer', async ({ page, api, pspNavigations }) => {
    await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

    expect(
      api.callsTo(`/rest/payment_schedules/booking/${BOOKING_ID}/overpayment_allowance`),
    ).toHaveLength(1);
    await amountField(page).fill('700');
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      amount: '700',
      action: 'PAYMENT_PARTIAL',
    });
  });

  test('rejects an amount of 0', async ({ page, api }) => {
    await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

    await amountField(page).fill('0');
    await amountField(page).blur();

    await expect(page.getByText('The amount must be greater than 0')).toBeVisible();
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
  });

  test('rejects an amount above the remaining total and the overpayment allowance', async ({
    page,
    api,
  }) => {
    await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

    await amountField(page).fill('1801');
    await amountField(page).blur();

    await expect(page.getByText('The amount cannot exceed the remaining total')).toBeVisible();
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
  });

  test('asks for a confirmation before paying above the due amount', async ({
    page,
    api,
    pspNavigations,
  }) => {
    await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

    await amountField(page).fill('1700');
    await acceptTerms(page);
    await submitButton(page).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Payment above the due amount')).toBeVisible();
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);

    await dialog.getByRole('button', { name: 'Confirm' }).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({ amount: '1700' });
  });

  test('cancelling the overpayment confirmation keeps the customer on the form', async ({
    page,
    api,
  }) => {
    await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

    await amountField(page).fill('1700');
    await acceptTerms(page);
    await submitButton(page).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();

    await expect(page.getByRole('dialog')).toBeHidden();
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
  });
});

test.describe('Buy now, pay later', () => {
  test('offers Oney when the amount is within its limit and pays with it', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(route.providers(providersByIssuer([PROVIDERS.paypal], [oneyProvider()])));
    await openPayment(page);

    await chooseBnpl(page, 'Oney');
    await expect(page.getByRole('radiogroup', { name: 'How do you want to pay?' })).toBeHidden();
    await acceptTerms(page);
    await submitButton(page).click();

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      provider_id: 'EHIPAYBNPL',
    });
  });

  test('hides Oney above its maximum amount', async ({ page, api }) => {
    api.use(route.providers(providersByIssuer([PROVIDERS.paypal], [oneyProvider(1000)])));
    await openPayment(page);

    await expect(page.getByText('Pay in full today')).toBeVisible();
    await expect(page.getByRole('button', { name: 'More information: Oney' })).toHaveCount(0);
  });
});

test.describe('Sellers', () => {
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
    expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
      customer_id: '987654321',
      provider_id: 'TRANSFER',
      connection_type: 'Manual',
      ...seller,
    });
  });

  test.describe('PARTNERS: salesman from the id_token', () => {
    test.use({ idpOptions: { profiles: { GO: { sub: 'partner-1', salesman_id: 'S-42' } } } });

    test('uses the salesman_id claim when the URL has none', async ({
      page,
      api,
      pspNavigations,
    }) => {
      await openPayment(page, { issuer: 'partners' });

      await chooseSchedule(page, 'Pay in full today');
      await payWithPaypal(page);

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect(api.callsTo('/rest/payment_redirect', 'POST')[0].body).toMatchObject({
        salesman_id: 'S-42',
      });
    });
  });
});
