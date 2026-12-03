## Context

`packages/app` is a Vite + React 19 app (wouter routing, `react-oidc-context` over `oidc-client-ts`, TanStack Query)
that renders `CapsPaymentForm` from `packages/sdk`. Its routes:

- `/:issuer/:type/:id` (`type` = `booking` | `proposal`) — the payment page; query parameters `locale`, `action`,
  `customer_id`, `callback_url` (required), `callback_url_seller`, `sales_network_id`, `salesman_id`,
  `opportunity_id`, `seller_email`, `back_url`, `reference`, `uuid`.
- `/:issuer/signin_redirect` — OIDC callback (authorization code + PKCE).
- `/:issuer/confirmation` — payment result (`payment_status`, `booking_id`, `payment_amount`, `payment_currency`).
- anything else — not found.

Authentication is required for a booking (any issuer) and for the seller issuers (GO, PARTNERS) whatever the type; a GM
proposal is anonymous. The IdP of PARTNERS is the GO one. The app calls, on its own origin:
`/rest/payment_config` (theme), `/rest/payment_content` (CMS wording), `/api/v3/customers/{customer}/bookings/{id}` or
`/api/v2/proposals/{id}` (stay) and `/api/v2/products/{product}`; the SDK adds `/rest/action_resolver`,
`/rest/payment_providers`, `/rest/payment_schedules`, `/rest/payment_providers/{id}/simulation`,
`/rest/payment_redirect` and a few `/api/v*` calls. Every call carries `x-api-key`, `x-issuer-type` and the bearer
token.

## Goals / Non-Goals

**Goals:**

- One E2E scenario per web app journey, headless, offline and deterministic, runnable with `pnpm test:e2e` and in CI.
- Mocks typed with the generated API types, so an API contract change breaks the build of the tests.
- No real credential, IdP, PSP, staging or production host involved — ever.

**Non-Goals:**

- Testing the CAPS server (it has its own Vitest suite) or the PSP hosted pages and widgets (hosted fields, PayPal
  button): their iframes and scripts are third-party and are aborted.
- Visual regression (Chromatic covers the SDK components).
- Cross-browser matrix: Chromium only for now; adding Firefox/WebKit is a one-line project change.

## Decisions

- **Playwright over Cypress**: no Cypress in the repo, Playwright is already a dependency (Vitest browser mode), its
  `page.route` mocks cross-origin requests (IdP) and navigations, and it runs several tabs/contexts in parallel.
  `@playwright/test` is pinned to the `playwright` version already in the lockfile so both share the browser download.
- **Dev server, `APP_ENV_LEVEL=e2e`**: the app is driven by `APP_ENV_LEVEL`, so a new `config/.env.e2e` holds fake
  values (IdPs `https://gm-idp.e2e.test` and `https://go-idp.e2e.test`, client ids `e2e-*`, API keys `e2e.*`,
  `REST_TARGET` pointing to a closed port). `NODE_ENV=test` drops the self-signed HTTPS plugin; `http://localhost` is a
  secure context, so PKCE (`crypto.subtle`) works. Running the dev server rather than a build keeps the loop fast and
  needs no build step in CI.
- **Mock at the browser network layer** (`page.route`/`context.route`), not with MSW in the app: the app code is
  untouched and the mocks also cover the IdP redirects. Three layers, installed by an auto fixture:
  1. a deny-all route aborting any request that is neither `localhost` nor `*.e2e.test` (Google Fonts, CDN images,
     PSP scripts…);
  2. a fake OpenID provider: discovery, `/authorize` answered by a `302` back to `redirect_uri` with a code (or an
     `error`), `/token` returning an unsigned id_token (`oidc-client-ts` decodes it but never checks a signature),
     `/userinfo`;
  3. an `ApiMock` dispatching `/rest/*` and `/api/*` to ordered routes (override first), recording every call (method,
     URL, headers, body) for assertions. A call nothing matches gets a `501` and fails the test.
- **The PSP redirect is asserted, never followed**: `/rest/payment_redirect` returns a redirect to
  `https://psp.e2e.test/...`; the test waits for the navigation request to that host and checks its method/URL/body, and
  the deny-all route aborts it.
- **Layout**: scenarios in `e2e/specs/` (Playwright `testDir`), one payment business case per file in
  `e2e/specs/payments/` (full payment, deposit, partial amount, BNPL, sellers, actions…), the legacy theme cases in
  `e2e/specs/payments/legacy/`, and in `e2e/specs/providers/` (per issuer, single provider, no provider), shared code beside them: `e2e/fixtures.ts`,
  `e2e/mocks/` (IdP and API mocks), `e2e/data/` (payloads) and `e2e/support/` (page helpers).
- **Fixtures** live in `e2e/data/` as builders typed with `packages/sdk/src/__generated__/index.schemas.ts` and
  `packages/app/src/__generated__` (deep-partial for the huge Club Med models), mirroring the Storybook mocks of
  `packages/sdk/src/__fixtures__/capsFormScenarios.tsx`.
- **Files are `*.e2e.ts`** so Vitest's default `*.spec|test.*` globs never pick them up; they are type-checked by a
  dedicated `tsconfig.e2e.json` referenced from the root `tsconfig.json` (`pnpm check`).
- **CI**: job `e2e` in stage `test`, image `mcr.microsoft.com/playwright:v<same version>-noble`, `CI=true` (retries 1,
  `forbidOnly`), artifacts `packages/app/e2e-results/` (HTML report, JUnit, traces/videos of failures), JUnit published
  as a test report.
- **Agent skills (tooling)**: `.agents/skills/playwright-cli` (drive a browser and Playwright tests through
  `npx playwright cli`, available with the local Playwright) and `.agents/skills/playwright-best-practices` (writing,
  debugging and CI guidance), installed with `npx skills add` and pinned in `skills-lock.json` (source commit and hash;
  `npx skills install` restores them). They are vendored as is, so oxfmt ignores `.agents/skills/playwright-*`.
  `playwright-cli` pre-approves `playwright-cli`/`npx playwright` commands in its `allowed-tools`. The
  `playwright-devops` and `playwright-test-results` skills were not kept: they target the `microsoft/playwright`
  GitHub Actions and CI database and need a GitHub token.

- **Conventions** (checked against `playwright-best-practices`):
  - locators by role, label or text; the CSS locators left have no accessible alternative and are wrapped in
    `e2e/support/app.ts` (`paymentForm`: the form has no name; `loader`: the trident loader is an unnamed alert in an
    `aria-hidden` backdrop; `submitButton`);
  - web-first assertions only: recorded API calls are read with `api.firstCall()` (an `expect.poll`), no
    `networkidle` or fixed wait, every negative assertion follows a positive one;
  - visually hidden radios are chosen by clicking their label, then asserted `toBeChecked`, never `force: true`;
  - page helpers are boxed `test.step`s, so a report shows the business step and the failure points to the spec;
  - the browser clock is fixed (`page.clock.setFixedTime`, `E2E_NOW`) so the 2027 fixtures and the id_token stay
    valid; timers are not faked, so the SDK retry back-off (about 7 s before a GET error shows) is waited for with
    a 20 s expect timeout in `errors.e2e.ts`;
  - a delayed mock reply is released when the test ends, and routes are removed with `unrouteAll({ behavior:
'ignoreErrors' })`;
  - the known bug is a `test.fail` with an `issue` annotation pointing to the Findings below;
  - not needed yet: sharding and tags (about 100 tests on one CI job).
- **Fixture fidelity**: a buy-now-pay-later provider has `category_payment_method: 'BuyNowPayLater'` (the server
  lists only those in `buy_now_pay_later_providers`); with another category the SDK sends it but never shows its card
  as selected.
- **Config**: `actionTimeout` 10 s and `navigationTimeout` 15 s; on CI the trace is recorded on the first retry and
  the video kept on failure; locally the trace is kept on failure and there is no video. The CI image already ships
  the browsers of the pinned version, so the job installs none.

## Risks / Trade-offs

- [Dev server start time on CI] → 120 s `webServer` timeout; the server is shared by every worker.
- [Mocks drifting from the real API] → typed fixtures on the generated types; `pnpm generate:types` updates both.
- [Selectors coupled to wording] → tests query by role and by the default content of the SDK/app, which the mocked
  `/rest/payment_content` leaves untouched unless a test overrides it.

## Findings (spike)

Behaviours found while writing the suite. They are not fixed by this change (tests only); the scenarios assert the
current behaviour, or are expected failures, and point here.

- **"Try again" does not refetch** (SDK `FlowErrorFallback`): after a failing `payment_providers`, the button resets
  the error boundary but no request is sent and the error stays. Scenario marked `test.fail`.
- **Stay errors bypass the "stay unavailable" wording**: `useStay` uses `useSuspenseQuery`, so a 404/500 on the booking
  or proposal throws to the app error boundary (`<h1>` with the server message, or "Something went wrong"); the
  `status === 'error'` branch of `PaymentPage` is unreachable.
- **Sign-in callback renders the stay header**: on `/gm/signin_redirect` the header already queries the booking with
  the stored URL parameters (`customer_id` from the URL, or none for GM → "customerId is required for booking type"),
  before the reload on the booking page. Timing dependent, not asserted.
- **Back link after login**: without `back_url`, the header back link falls back to `document.referrer`, which is the
  IdP callback URL after a login.
- **Unknown route on a fresh session** stays on the loader: the not-found page needs payment parameters already stored.
- **Partial CMS `app` wording is dropped as a whole**: one missing key makes the app use its default (English) wording
  for every key.
- **Partial amount field**: its visible label is not associated with the input (accessible name "amount").
- **IdP errors** (denied authorization, token failure, discovery down) show no login message: the stay header fails
  without a customer ("customerId is required for booking type") and the app error boundary shows "Something went
  wrong".
- **Provider visibility per issuer** is a server rule (`PaymentProvidersService` + `x-issuer-type`); the SDK does not
  filter. The mock emulates the rule, the scenarios check the header and the rendering.
- **Billing address errors**: a missing required field shows no message, only a red outline and the focus.
- **Legacy labels**: the billing address and contact choice inputs of the legacy theme have no associated label
  (accessible names are the field paths or generated ids).
- **Donation terms**: the current theme asks for them when confirming the donation, the legacy theme only at submit.
- **Out of scope**: the card hosted fields (Cybersource, HiPay, Ixopay) and Uplift load the PSP SDK from its servers;
  they are covered by the SDK unit and Storybook tests, not by this suite.
- **Fake integrations**: the iframe PSP page is served on the app origin (the only origin the SDK listens to), the
  HiPay SDK is a stub script, WeChat polls a mocked `/api/v0/payments/{id}/status`.
