import type { Locator, Page } from '@playwright/test';

import { BOOKING_ID, CALLBACK_URL, PROPOSAL_ID } from '../data/api';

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

/** Opens the payment page and waits for the form (login round trip included when required). */
export async function openPayment(page: Page, options?: PaymentUrlOptions) {
  await page.goto(paymentUrl(options));
  await page.locator('form#payment-form').waitFor();
}

export const submitButton = (page: Page) => page.locator('button[type=submit][form=payment-form]');

/** Selects a payment provider (current theme): its radio is visually hidden, the row is the click target. */
export const chooseProvider = (page: Page, description: string) =>
  page.getByRole('radiogroup').getByText(description, { exact: true }).click();

/** Selects a schedule card (current theme) by its title, e.g. "Pay in full today" or "Pay in 2x". */
export const chooseSchedule = (page: Page, title: string) =>
  selectCard(page.getByText(title, { exact: true }));

/** Selects a buy-now-pay-later card (current theme), e.g. "Oney", by its "More information" button. */
export const chooseBnpl = (page: Page, name: string) =>
  selectCard(page.getByRole('button', { name: `More information: ${name}` }));

const selectCard = (anchor: Locator) =>
  anchor
    .locator('xpath=ancestor::*[.//button[normalize-space()="Select this option"]][1]')
    .getByRole('button', { name: 'Select this option' })
    .click();

/** Ticks the terms and conditions of sale (the checkbox is visually hidden behind its label). */
export const acceptTerms = (page: Page) =>
  page.getByText(/^I acknowledge that confirming my booking entails a payment obligation/).click();

/** Picks PayPal, accepts the terms and submits the payment form. */
export const payWithPaypal = async (page: Page) => {
  await chooseProvider(page, 'Pay with PayPal');
  await acceptTerms(page);
  await submitButton(page).click();
};
