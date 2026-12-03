import type { Locator, Page } from '@playwright/test';

import { BOOKING_ID, CALLBACK_URL, PROPOSAL_ID } from '../data/api';
import { expect, test } from '../fixtures';

export type Issuer = 'gm' | 'go' | 'partners';

export type PaymentUrlOptions = {
  issuer?: Issuer;
  type?: 'booking' | 'proposal';
  id?: string;
  params?: Record<string, string | undefined>;
};

/** URL of the payment page, with the query parameters the Club Med sites and the seller tools send. */
export const paymentUrl = ({
  issuer = 'gm',
  type = 'booking',
  id,
  params = {},
}: PaymentUrlOptions = {}) => {
  const search = new URLSearchParams();
  const defaults: Record<string, string | undefined> = {
    locale: 'fr-FR',
    callback_url: CALLBACK_URL,
    customer_id: issuer === 'gm' ? undefined : '987654321',
  };
  for (const [key, value] of Object.entries({ ...defaults, ...params })) {
    if (value !== undefined) search.set(key, value);
  }
  return `/${issuer}/${type}/${id ?? (type === 'booking' ? BOOKING_ID : PROPOSAL_ID)}?${search}`;
};

/**
 * The SDK payment form. It has no accessible name (no `aria-label`), so it is found by its id, which the submit
 * buttons reference with `form="payment-form"`.
 */
export const paymentForm = (page: Page) => page.locator('#payment-form');

/**
 * The full-page loader (trident `Loader`): `role="alert"` without a name, inside an `aria-hidden` backdrop, so no role
 * locator reaches it. Matched by its Club Med trident logo.
 */
export const loader = (page: Page) => page.locator('svg[viewBox="0 0 140 140"]');

/** Opens the payment page and waits for the form (login round trip included when required). */
export const openPayment = (page: Page, options?: PaymentUrlOptions) =>
  test.step(
    'open the payment page',
    async () => {
      await page.goto(paymentUrl(options));
      await expect(paymentForm(page)).toBeVisible();
    },
    { box: true },
  );

/**
 * The submit button of the form. Its label depends on the provider ("Go to our payment partner", "Pay", "Continue"…)
 * and is asserted by the tests that care; this helper matches it by its link to the form.
 */
export const submitButton = (page: Page) => page.locator('button[type=submit][form=payment-form]');

/** Selects a payment provider (current theme): its radio is visually hidden, the row is the click target. */
export const chooseProvider = (page: Page, description: string) =>
  test.step(
    `choose the provider "${description}"`,
    async () => {
      await page.getByRole('radiogroup').getByText(description, { exact: true }).click();
      await expect(page.getByRole('radio', { name: description })).toBeChecked();
    },
    { box: true },
  );

/** Selects a schedule card (current theme) by its title, e.g. "Pay in full today" or "Pay in 2x". */
export const chooseSchedule = (page: Page, title: string) =>
  test.step(
    `choose the schedule "${title}"`,
    () => selectCard(page, page.getByText(title, { exact: true })),
    { box: true },
  );

/** Selects a buy-now-pay-later card (current theme), e.g. "Oney", by its "More information" button. */
export const chooseBnpl = (page: Page, name: string) =>
  test.step(
    `choose the buy now, pay later option "${name}"`,
    () => selectCard(page, page.getByRole('button', { name: `More information: ${name}` })),
    { box: true },
  );

/**
 * The cards share the same "Select this option" button (no card-specific name): the card is the innermost element
 * holding both the anchor and its select (or "Selected option") button. A selected card is left as is.
 */
const selectCard = async (page: Page, anchor: Locator) => {
  const card = page
    .locator('div')
    .filter({ has: anchor })
    .filter({ has: page.getByRole('button', { name: /^(Select this option|Selected option)$/ }) })
    .last();
  const select = card.getByRole('button', { name: 'Select this option' });
  const selected = card.getByRole('button', { name: 'Selected option' });
  // `isVisible()` does not wait: wait for the card's button before reading its state.
  await expect(select.or(selected)).toBeVisible();
  if (await select.isVisible()) await select.click();
  await expect(selected).toBeVisible();
};

/** Ticks the terms and conditions of sale (the checkbox is visually hidden behind its label). */
export const acceptTerms = (page: Page) =>
  test.step(
    'accept the terms and conditions of sale',
    async () => {
      await page
        .getByText(/^I acknowledge that confirming my booking entails a payment obligation/)
        .click();
      await expect(page.getByRole('checkbox', { name: /^I acknowledge/ })).toBeChecked();
    },
    { box: true },
  );

/** GM only (PayPal is not offered to sellers): picks PayPal, accepts the terms and submits the payment form. */
export const payWithPaypal = (page: Page) =>
  test.step(
    'pay with PayPal',
    async () => {
      await chooseProvider(page, 'Pay with PayPal');
      await acceptTerms(page);
      await submitButton(page).click();
    },
    { box: true },
  );

/** The contact choices of a seller: how the customer receives the payment link. */
export type SellerContact = 'By Email' | 'By SMS' | 'By Phone';

/**
 * Seller payment (GO, PARTNERS): picks a provider of the seller catalogue, checks the contact choice it requires is
 * shown, picks the contact (email by default), accepts the terms and submits the payment form.
 */
export const payAsSeller = (page: Page, provider: string, contact: SellerContact = 'By Email') =>
  test.step(
    `send the payment link "${provider}" ${contact.toLowerCase()}`,
    async () => {
      await chooseProvider(page, provider);
      await expect(page.getByRole('radio', { name: 'By Email' })).toBeVisible();
      if (contact !== 'By Email') await page.getByText(contact, { exact: true }).click();
      await expect(page.getByRole('radio', { name: contact })).toBeChecked();
      await acceptTerms(page);
      await submitButton(page).click();
    },
    { box: true },
  );
