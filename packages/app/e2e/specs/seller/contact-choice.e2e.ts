import { expect, test } from '../../fixtures';
import { chooseProvider, chooseSchedule, openPayment, payAsSeller } from '../../support/app';
import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

/**
 * Every provider of the seller catalogue (VoxPay pay by link) requires the contact choice: the seller chooses how the
 * customer receives the payment link (template 6 = email, 4 = SMS, 1 = phone call), prefilled from the customer
 * profile. The GM never sees it.
 */
test.describe('Seller: contact choice', () => {
  test(
    'sends the link by email by default, with the customer email',
    {
      tag: DOCS_TAG,
    },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page, { issuer: 'go' });
      await chooseSchedule(page, 'Pay in full today');
      await chooseProvider(page, 'Send a card payment link');

      await expect(page.getByRole('radio', { name: 'By Email' })).toBeChecked();
      await expect(page.getByRole('textbox', { name: 'Email address' })).toHaveValue(
        'jeanne.martin@example.test',
      );
      await expect(page.getByRole('radio', { name: 'By Phone' })).toHaveCount(0);
      await captureForDocs(page, {
        screen: 'screen-page-paiement-vendeur',
        view: 'lien-paiement',
        zones: {
          providers: page.getByRole('radiogroup'),
          contact: blockOf(page, page.getByText('By Email'), page.getByText('By SMS')),
          email: page.getByRole('textbox', { name: 'Email address' }),
        },
      });
      await payAsSeller(page, 'Send a card payment link');

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        provider_id: 'EVOXPAY',
        template_id: '6',
        billing_details: { email: 'jeanne.martin@example.test' },
      });
    },
  );

  test('sends the link by SMS', { tag: DOCS_TAG }, async ({ page, api, pspNavigations }) => {
    await openPayment(page, { issuer: 'go' });
    await chooseSchedule(page, 'Pay in full today');

    await chooseProvider(page, 'Send a bank transfer link');
    await page.getByText('By SMS', { exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Mobile phone' })).toHaveValue('+33612345678');
    await captureForDocs(page, {
      screen: 'screen-page-paiement-vendeur',
      view: 'lien-paiement-sms',
      zones: {
        contact: blockOf(page, page.getByText('By Email'), page.getByText('By SMS')),
        mobile: page.getByRole('textbox', { name: 'Mobile phone' }),
      },
    });
    await payAsSeller(page, 'Send a bank transfer link', 'By SMS');

    await expect.poll(() => pspNavigations.length).toBe(1);
    expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
      provider_id: 'EVOXPAYSCT',
      template_id: '4',
      billing_details: { mobile_phone: '+33612345678' },
    });
  });

  test(
    'on a call (reference in the URL), the card payment can be made by phone',
    {
      tag: DOCS_TAG,
    },
    async ({ page, api, pspNavigations }) => {
      await openPayment(page, { issuer: 'go', params: { reference: 'CALL-1', uuid: 'e2e-uuid' } });
      await chooseSchedule(page, 'Pay in full today');
      await chooseProvider(page, 'Send a card payment link');
      await page.getByText('By Phone', { exact: true }).click();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-vendeur',
        view: 'paiement-telephone',
        zones: { contact: blockOf(page, page.getByText('By Email'), page.getByText('By Phone')) },
      });

      await payAsSeller(page, 'Send a card payment link', 'By Phone');

      await expect.poll(() => pspNavigations.length).toBe(1);
      expect((await api.firstCall('/rest/payment_redirect', 'POST')).body).toMatchObject({
        template_id: '1',
        reference: 'CALL-1',
        uuid: 'e2e-uuid',
      });
    },
  );

  test(
    'the phone call is disabled for a provider other than a credit card',
    { tag: DOCS_TAG },
    async ({ page }) => {
      await openPayment(page, { issuer: 'go', params: { reference: 'CALL-1' } });
      await chooseSchedule(page, 'Pay in full today');
      await chooseProvider(page, 'Send a bank transfer link');

      await expect(page.getByRole('radio', { name: 'By Phone' })).toBeDisabled();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-vendeur',
        view: 'telephone-desactive',
        zones: { contact: blockOf(page, page.getByText('By Email'), page.getByText('By Phone')) },
      });
    },
  );
});
