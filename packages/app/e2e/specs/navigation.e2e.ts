import { BOOKING_ID, route } from '../data/api';
import { expect, test } from '../fixtures';
import { frenchAppContent } from '../data/content';
import { reply } from '../mocks/api';
import { openPayment, paymentUrl } from '../support/app';
import { captureForDocs, DOCS_TAG } from '../support/docs';

test.describe('Routing', () => {
  test('an unknown page shows "not found"', { tag: DOCS_TAG }, async ({ page }) => {
    // Known gap: on a fresh session (no payment parameters stored yet) the page stays on the loader.
    await openPayment(page, { type: 'proposal' });
    await page.goto('/gm/unknown');

    await expect(page.getByText('404 not found')).toBeVisible();
    await captureForDocs(page, {
      screen: 'screen-page-paiement-erreurs',
      view: 'page-introuvable',
      zones: { 'not-found': page.getByText('404 not found') },
    });
  });

  test('a partial CMS wording falls back to the default one', async ({ page, api }) => {
    api.use(route.content(reply({ app: { payment: { title: 'Paiement' } } })));
    await openPayment(page, { type: 'proposal' });

    await expect(page.getByRole('heading', { name: 'Payment', exact: true })).toBeVisible();
  });

  test(
    'a payment URL without callback_url is rejected as invalid',
    { tag: DOCS_TAG },
    async ({ page, api }) => {
      await page.goto(paymentUrl({ params: { callback_url: undefined } }));

      await expect(page).toHaveURL(/\/400\?error=invalid_parameters$/);
      await captureForDocs(page, {
        screen: 'screen-page-paiement-erreurs',
        view: 'parametres-invalides',
      });
      expect(api.callsTo(/^\/rest\/action_resolver/)).toEqual([]);
    },
  );

  test('a payment URL with an invalid locale is rejected as invalid', async ({ page, api }) => {
    await page.goto(paymentUrl({ type: 'proposal', params: { locale: 'french' } }));

    await expect(page).toHaveURL(/\/400\?error=invalid_parameters$/);
    expect(api.callsTo(/^\/rest\/action_resolver/)).toEqual([]);
  });

  test('an unknown issuer fails without signing in', async ({ page, idp, api }) => {
    await page.goto(`/xx/booking/${BOOKING_ID}?callback_url=https://www.clubmed.e2e.test`);

    await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
    expect(idp.authorizeRequests).toHaveLength(0);
    expect(api.calls).toEqual([]);
  });

  test('the back link of the header goes to back_url', async ({ page }) => {
    await openPayment(page, {
      type: 'proposal',
      params: { back_url: 'https://www.clubmed.e2e.test/proposal' },
    });

    await expect(page.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      'https://www.clubmed.e2e.test/proposal',
    );
  });
});

test.describe('Locale', () => {
  test('the locale of the URL is sent to the API and the IdP and formats the stay', async ({
    page,
    api,
    idp,
  }) => {
    await openPayment(page, { params: { locale: 'en-GB' } });

    expect(idp.authorizeRequests[0].searchParams.get('locale')).toBe('en-GB');
    const languages = new Set(api.calls.map((call) => call.headers['accept-language']));
    expect(languages).toEqual(new Set(['en-GB']));
    await expect(page.getByText('From 12 Dec 2027 to 19 Dec 2027')).toBeVisible();
    await expect(page.getByText('£', { exact: false })).toHaveCount(0);
  });

  test('switching the locale reloads the CMS wording', async ({ page, api }) => {
    api.use(
      route.content((request) =>
        reply(request.headers()['accept-language'] === 'fr-FR' ? { app: frenchAppContent } : {}),
      ),
    );

    await openPayment(page, { type: 'proposal', params: { locale: 'fr-FR' } });
    await expect(page.getByRole('heading', { name: 'Paiement' })).toBeVisible();

    await openPayment(page, { type: 'proposal', params: { locale: 'en-GB' } });
    await expect(page.getByRole('heading', { name: 'Payment', exact: true })).toBeVisible();
  });

  test('without a locale, the browser language is used', async ({ page, api }) => {
    await openPayment(page, { type: 'proposal', params: { locale: undefined } });

    const config = await api.firstCall('/rest/payment_config');
    expect(config.headers['accept-language']).toBe('fr-FR');
  });
});

test.describe('Confirmation', () => {
  const confirmationUrl = (issuer: string, status: string) =>
    `/${issuer}/confirmation?${new URLSearchParams({
      locale: 'fr-FR',
      payment_status: status,
      booking_id: BOOKING_ID,
      payment_amount: '2000',
      payment_currency: 'EUR',
    })}`;

  test('a validated payment', { tag: DOCS_TAG }, async ({ page, idp }) => {
    await page.goto(confirmationUrl('gm', 'OK'));

    await expect(page.getByRole('heading', { name: 'Payment confirmation - GM' })).toBeVisible();
    await expect(page.getByText(BOOKING_ID)).toBeVisible();
    await expect(page.getByText('2 000,00 €')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Your payment has been validated' }),
    ).toBeVisible();
    expect(idp.authorizeRequests).toHaveLength(0);
    await captureForDocs(page, {
      screen: 'screen-confirmation-paiement',
      view: 'validee',
      zones: {
        title: page.getByRole('heading', { name: 'Payment confirmation - GM' }),
        status: page.getByRole('heading', { name: 'Your payment has been validated' }),
        booking: page.getByText(BOOKING_ID),
        amount: page.getByText('2 000,00 €'),
      },
    });
  });

  test('a failed payment', { tag: DOCS_TAG }, async ({ page }) => {
    await page.goto(confirmationUrl('gm', 'KO'));

    await expect(page.getByRole('heading', { name: 'Your payment has failed' })).toBeVisible();
    await captureForDocs(page, {
      screen: 'screen-confirmation-paiement',
      view: 'echouee',
      zones: { status: page.getByRole('heading', { name: 'Your payment has failed' }) },
    });
  });

  test('any status other than OK is shown as failed', async ({ page }) => {
    await page.goto(confirmationUrl('gm', 'REFUSED_PSP'));

    await expect(page.getByRole('heading', { name: 'Your payment has failed' })).toBeVisible();
  });

  test('formats the amount in the currency and locale of the payment', async ({ page }) => {
    await page.goto(
      `/gm/confirmation?${new URLSearchParams({
        locale: 'en-GB',
        payment_status: 'OK',
        booking_id: BOOKING_ID,
        payment_amount: '1234.5',
        payment_currency: 'USD',
      })}`,
    );

    await expect(page.getByText('US$1,234.50')).toBeVisible();
  });

  test('a PARTNERS confirmation requires the login on the GO identity provider', async ({
    page,
    idp,
  }) => {
    await page.goto(confirmationUrl('partners', 'OK'));

    await expect(
      page.getByRole('heading', { name: 'Payment confirmation - PARTNERS' }),
    ).toBeVisible();
    expect(idp.authorizeRequests).toHaveLength(1);
    expect(idp.authorizeRequests[0].host).toBe('go-idp.e2e.test');
  });

  test(
    'a seller confirmation requires the seller login',
    { tag: DOCS_TAG },
    async ({ page, idp }) => {
      await page.goto(confirmationUrl('go', 'OK'));

      await expect(page.getByRole('heading', { name: 'Payment confirmation - GO' })).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-confirmation-paiement',
        view: 'validee-vendeur',
        zones: { title: page.getByRole('heading', { name: 'Payment confirmation - GO' }) },
      });
      expect(idp.authorizeRequests).toHaveLength(1);
    },
  );

  test('uses the CMS wording', async ({ page, api }) => {
    api.use(route.content(reply({ app: frenchAppContent })));
    await page.goto(confirmationUrl('gm', 'OK'));

    await expect(
      page.getByRole('heading', { name: 'Confirmation de paiement - GM' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Votre paiement a été validé' })).toBeVisible();
  });
});
