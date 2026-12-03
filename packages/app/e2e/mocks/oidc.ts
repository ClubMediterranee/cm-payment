import type { BrowserContext, Request, Route } from '@playwright/test';

import { E2E_NOW } from '../data/api';

/** Fake identity providers of `config/.env.e2e`: GM on its own host, GO and PARTNERS share the GO one. */
export const IDP_HOSTS = {
  GM: 'gm-idp.e2e.test',
  GO: 'go-idp.e2e.test',
} as const;

export const ACCESS_TOKEN = 'e2e-access-token';

export type IdpProfile = {
  sub: string;
  email?: string;
  salesman_id?: string;
  [claim: string]: unknown;
};

export type IdpOptions = {
  /** Claims of the id_token, per IdP host key. */
  profiles?: Partial<Record<keyof typeof IDP_HOSTS, IdpProfile>>;
  /** Redirects back with `?error=` instead of a code (e.g. `access_denied`). */
  authorizeError?: string;
  /** HTTP status of the token endpoint (default 200). */
  tokenStatus?: number;
  /** HTTP status of the discovery document (default 200). */
  discoveryStatus?: number;
};

export const DEFAULT_PROFILES: Record<keyof typeof IDP_HOSTS, IdpProfile> = {
  GM: { sub: '123456789', email: 'gm.e2e@example.test' },
  GO: { sub: 'go-seller-1', email: 'go.e2e@example.test' },
};

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
};

const base64Url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** Unsigned JWT: oidc-client-ts decodes the id_token but does not verify its signature (that's the IdP's job). */
export const fakeJwt = (claims: object) =>
  `${base64Url({ alg: 'none', typ: 'JWT' })}.${base64Url(claims)}.e2e`;

export type IdpRecorder = {
  authorizeRequests: URL[];
  tokenRequests: URLSearchParams[];
};

/**
 * Answers the OpenID Connect endpoints used by `oidc-client-ts` (authorization code + PKCE): discovery, authorize
 * (redirects straight back to the app with a code, no login form), token and userinfo.
 */
export async function mockIdp(
  context: BrowserContext,
  options: IdpOptions = {},
): Promise<IdpRecorder> {
  const recorder: IdpRecorder = { authorizeRequests: [], tokenRequests: [] };
  const nonces = new Map<string, string | null>();

  for (const [key, host] of Object.entries(IDP_HOSTS) as [keyof typeof IDP_HOSTS, string][]) {
    const issuer = `https://${host}`;
    const profile = { ...DEFAULT_PROFILES[key], ...options.profiles?.[key] };

    await context.route(`${issuer}/**`, async (route: Route, request: Request) => {
      const url = new URL(request.url());

      if (request.method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: CORS });
      }

      switch (url.pathname) {
        case '/.well-known/openid-configuration':
          return route.fulfill({
            status: options.discoveryStatus ?? 200,
            headers: CORS,
            json: {
              issuer,
              authorization_endpoint: `${issuer}/authorize`,
              token_endpoint: `${issuer}/token`,
              userinfo_endpoint: `${issuer}/userinfo`,
              end_session_endpoint: `${issuer}/logout`,
              jwks_uri: `${issuer}/jwks`,
              response_types_supported: ['code'],
              grant_types_supported: ['authorization_code', 'refresh_token'],
              code_challenge_methods_supported: ['S256'],
              scopes_supported: ['openid', 'profile', 'email', 'clubmed'],
            },
          });

        case '/authorize': {
          recorder.authorizeRequests.push(url);
          const state = url.searchParams.get('state') ?? '';
          const back = new URL(url.searchParams.get('redirect_uri')!);

          if (options.authorizeError) {
            back.searchParams.set('error', options.authorizeError);
            back.searchParams.set('error_description', 'E2E identity provider error');
          } else {
            const code = `e2e-code-${recorder.authorizeRequests.length}`;
            nonces.set(code, url.searchParams.get('nonce'));
            back.searchParams.set('code', code);
          }
          back.searchParams.set('state', state);

          return route.fulfill({ status: 302, headers: { location: back.toString() } });
        }

        case '/token': {
          const body = new URLSearchParams(request.postData() ?? '');
          recorder.tokenRequests.push(body);

          if (options.tokenStatus && options.tokenStatus >= 400) {
            return route.fulfill({
              status: options.tokenStatus,
              headers: CORS,
              json: { error: 'invalid_grant', error_description: 'E2E token error' },
            });
          }

          const now = Math.floor(E2E_NOW.getTime() / 1000);
          const nonce = nonces.get(body.get('code') ?? '');

          return route.fulfill({
            headers: CORS,
            json: {
              access_token: ACCESS_TOKEN,
              token_type: 'Bearer',
              expires_in: 3600,
              scope: 'openid profile email clubmed',
              id_token: fakeJwt({
                iss: issuer,
                aud: body.get('client_id'),
                iat: now,
                exp: now + 3600,
                ...(nonce ? { nonce } : {}),
                ...profile,
              }),
            },
          });
        }

        case '/userinfo':
          return route.fulfill({ headers: CORS, json: profile });

        default:
          return route.fulfill({ status: 404, headers: CORS, body: 'Not mocked' });
      }
    });
  }

  return recorder;
}
