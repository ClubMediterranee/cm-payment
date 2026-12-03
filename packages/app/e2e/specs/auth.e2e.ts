import { BOOKING_ID, PROPOSAL_ID } from '../data/api';
import { expect, test } from '../fixtures';
import { ACCESS_TOKEN } from '../mocks/oidc';
import { openPayment, paymentForm, paymentUrl } from '../support/app';
import { captureForDocs, DOCS_TAG } from '../support/docs';

const LOGINS = [
  { issuer: 'gm', host: 'gm-idp.e2e.test', clientId: 'e2e-gm-client', apiKey: 'e2e.gm-ca.api-key' },
  { issuer: 'go', host: 'go-idp.e2e.test', clientId: 'e2e-go-client', apiKey: 'e2e.go.api-key' },
  {
    issuer: 'partners',
    host: 'go-idp.e2e.test',
    clientId: 'e2e-go-client',
    apiKey: 'e2e.partners.api-key',
  },
] as const;

test.describe('Login', () => {
  for (const { issuer, host, clientId, apiKey } of LOGINS) {
    test(`${issuer.toUpperCase()}: a booking signs in with the authorization code flow and PKCE`, async ({
      page,
      idp,
      api,
    }) => {
      const url = paymentUrl({ issuer, params: { action: 'PAYMENT_SOLDE' } });
      await openPayment(page, { issuer, params: { action: 'PAYMENT_SOLDE' } });

      expect(idp.authorizeRequests).toHaveLength(1);
      const authorize = idp.authorizeRequests[0];
      expect(authorize.host).toBe(host);
      expect(Object.fromEntries(authorize.searchParams)).toMatchObject({
        client_id: clientId,
        response_type: 'code',
        scope: 'openid profile email clubmed',
        redirect_uri: `http://localhost:${new URL(page.url()).port}/${issuer}/signin_redirect`,
        code_challenge_method: 'S256',
        locale: 'fr-FR',
      });
      expect(authorize.searchParams.get('code_challenge')).toBeTruthy();

      expect(idp.tokenRequests).toHaveLength(1);
      expect(Object.fromEntries(idp.tokenRequests[0])).toMatchObject({
        grant_type: 'authorization_code',
        client_id: clientId,
        code: 'e2e-code-1',
      });
      expect(idp.tokenRequests[0].get('code_verifier')).toBeTruthy();

      // Back on the payment page with every original parameter.
      await expect(page).toHaveURL(new URL(url, page.url()).toString());

      const resolver = await api.firstCall(`/rest/action_resolver/booking/${BOOKING_ID}`);
      expect(resolver.headers).toMatchObject({
        authorization: `Bearer ${ACCESS_TOKEN}`,
        'x-issuer-type': issuer.toUpperCase(),
        'x-api-key': apiKey,
        'accept-language': 'fr-FR',
      });
      expect(Object.fromEntries(resolver.url.searchParams)).toMatchObject({
        action: 'PAYMENT_SOLDE',
        customer_id: issuer === 'gm' ? '123456789' : '987654321',
      });
    });
  }

  test('GM: the customer of a booking is the subject of the id_token, not the query parameter', async ({
    page,
    api,
  }) => {
    await openPayment(page, { params: { customer_id: '111' } });

    const bookingCalls = api.callsTo(/^\/api\/v3\/customers\/\d+\/bookings\//);
    expect(bookingCalls.at(-1)?.url.pathname).toBe(
      `/api/v3/customers/123456789/bookings/${BOOKING_ID}`,
    );
    const otherCustomerIds = api
      .callsTo(/^\/rest\//)
      .map((call) => call.url.searchParams.get('customer_id'))
      .filter((id) => id !== null && id !== '123456789');
    expect(otherCustomerIds).toEqual([]);
    // Known gap (timing dependent, so not asserted): the sign-in callback page may already render the stay header
    // with the URL `customer_id` before the reload on the booking page. See the change design.md.
  });

  test('GM: a proposal is paid without signing in', async ({ page, idp, api }) => {
    await openPayment(page, { type: 'proposal' });

    expect(idp.authorizeRequests).toHaveLength(0);
    const resolver = await api.firstCall(`/rest/action_resolver/proposal/${PROPOSAL_ID}`);
    expect(resolver.headers.authorization).toBeUndefined();
    expect(resolver.headers['x-api-key']).toBe('e2e.gm-be.api-key');
  });

  for (const issuer of ['go', 'partners'] as const) {
    test(`${issuer.toUpperCase()}: a proposal requires a seller login`, async ({
      page,
      idp,
      api,
    }) => {
      await openPayment(page, { issuer, type: 'proposal' });

      expect(idp.authorizeRequests).toHaveLength(1);
      const resolver = await api.firstCall(`/rest/action_resolver/proposal/${PROPOSAL_ID}`);
      expect(resolver.headers.authorization).toBe(`Bearer ${ACCESS_TOKEN}`);
    });
  }

  test('a valid session is reused without a new login', async ({ page, idp }) => {
    await openPayment(page);
    await openPayment(page, { params: { locale: 'en-GB' } });

    expect(idp.authorizeRequests).toHaveLength(1);
  });

  test('an expired session signs in again', async ({ page, idp }) => {
    await openPayment(page);
    await page.evaluate(() => {
      for (const key of Object.keys(localStorage).filter((k) => k.startsWith('oidc.user:'))) {
        const user = JSON.parse(localStorage.getItem(key)!);
        localStorage.setItem(key, JSON.stringify({ ...user, expires_at: 1 }));
      }
    });

    await openPayment(page);

    expect(idp.authorizeRequests).toHaveLength(2);
  });
});

test.describe('Login errors', () => {
  test.describe('the IdP denies the authorization', () => {
    test.use({ idpOptions: { authorizeError: 'access_denied' } });

    test(
      'stays on the sign-in callback without calling the payment API',
      { tag: DOCS_TAG },
      async ({ page, api }) => {
        await page.goto(paymentUrl());

        await expect(page).toHaveURL(/\/gm\/signin_redirect\?error=access_denied/);
        // No login message: the stay header fails without a customer and the app error boundary shows its fallback
        // (see the change design.md).
        await expect(page.getByText('Something went wrong')).toBeVisible();
        await captureForDocs(page, {
          screen: 'screen-page-paiement-erreurs',
          view: 'erreur-connexion',
          zones: { 'login-error': page.getByText('Something went wrong') },
        });
        await expect(paymentForm(page)).toHaveCount(0);
        expect(
          api.callsTo(/^\/rest\/(action_resolver|payment_providers|payment_redirect)/),
        ).toEqual([]);
      },
    );
  });

  test.describe('the token exchange fails', () => {
    test.use({ idpOptions: { tokenStatus: 400 } });

    test('does not open the payment form', async ({ page, idp, api }) => {
      await page.goto(paymentUrl());

      await expect.poll(() => idp.tokenRequests.length).toBe(1);
      await expect(page.getByText('Something went wrong')).toBeVisible();
      await expect(paymentForm(page)).toHaveCount(0);
      expect(api.callsTo(/^\/rest\/(action_resolver|payment_redirect)/)).toEqual([]);
    });
  });

  test.describe('the IdP discovery document is unavailable', () => {
    test.use({ idpOptions: { discoveryStatus: 503 } });

    test('does not open the payment form', async ({ page, idp, api }) => {
      await page.goto(paymentUrl());

      await expect(page.getByText('Something went wrong')).toBeVisible();
      await expect(paymentForm(page)).toHaveCount(0);
      expect(idp.authorizeRequests).toHaveLength(0);
      expect(api.callsTo(/^\/rest\/action_resolver/)).toEqual([]);
    });
  });
});
