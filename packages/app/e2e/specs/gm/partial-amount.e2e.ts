import type { Page } from '@playwright/test';

import { BOOKING_ID, GM_PROVIDERS, providersByIssuer, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { reply } from '../../mocks/api';
import { acceptTerms, openPayment, submitButton } from '../../support/app';
import { captureForDocs, DOCS_TAG } from '../../support/docs';

test.describe('PAYMENT_PARTIAL: free amount', () => {
  test.beforeEach(({ api }) => {
    api.use(
      route.action(reply({ action: 'PAYMENT_PARTIAL' })),
      route.schedules(reply([{ amount: 1500, deadline: '20271031', currency: 'EUR' }])),
      route.overpayment(reply({ amount: 300 })),
      route.providers(providersByIssuer({ gm: [GM_PROVIDERS.paypal] })),
    );
  });

  // The visible label "Amount desired by the client" is not associated with the input: its accessible name is "amount".
  const amountField = (page: Page) => page.getByRole('spinbutton', { name: 'amount' });

  test(
    'pays the amount typed by the customer',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

      expect(
        api.callsTo(`/rest/payment_schedules/booking/${BOOKING_ID}/overpayment_allowance`),
      ).toHaveLength(1);
      await amountField(page).fill('700');
      await acceptTerms(page);
      await captureForDocs(page, {
        screen: 'screen-page-paiement',
        view: 'montant-libre',
        zones: { amount: amountField(page) },
      });
      await submitButton(page).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        amount: '700',
        action: 'PAYMENT_PARTIAL',
      });
    },
  );

  test('rejects an amount of 0', { tag: DOCS_TAG }, async ({ page, api }) => {
    await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

    await amountField(page).fill('0');
    await amountField(page).blur();

    await expect(page.getByText('The amount must be greater than 0')).toBeVisible();
    await captureForDocs(page, {
      screen: 'screen-page-paiement-validations',
      view: 'montant-nul',
      zones: { 'amount-error': page.getByText('The amount must be greater than 0') },
    });
    expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
  });

  test(
    'rejects an amount above the remaining total and the overpayment allowance',
    { tag: DOCS_TAG },
    async ({ page, api }) => {
      await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

      await amountField(page).fill('1801');
      await amountField(page).blur();

      await expect(page.getByText('The amount cannot exceed the remaining total')).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-validations',
        view: 'montant-trop-eleve',
        zones: { 'amount-error': page.getByText('The amount cannot exceed the remaining total') },
      });
      expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);
    },
  );

  test(
    'asks for a confirmation before paying above the due amount',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page, { params: { action: 'PAYMENT_PARTIAL' } });

      await amountField(page).fill('1700');
      await acceptTerms(page);
      await submitButton(page).click();

      const dialog = page.getByRole('dialog');
      await expect(dialog.getByText('Payment above the due amount')).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement',
        view: 'surpaiement',
        zones: { overpayment: dialog },
      });
      expect(api.callsTo('/rest/payment_redirect', 'POST')).toEqual([]);

      await dialog.getByRole('button', { name: 'Confirm' }).click();

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        amount: '1700',
      });
    },
  );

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
