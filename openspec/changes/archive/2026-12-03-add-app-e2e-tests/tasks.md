## 1. Setup

- [x] 1.1 Add `@playwright/test` (same version as `playwright`) and `@types/node` as root dev dependencies
- [x] 1.2 Add `packages/app/config/.env.e2e` with fake IdP hosts, client ids and API keys
- [x] 1.3 Add `packages/app/playwright.config.ts` (dev server with `APP_ENV_LEVEL=e2e`, HTML/JUnit reports, traces)
- [x] 1.4 Add `tsconfig.e2e.json` referenced by the root `tsconfig.json`; ignore `packages/app/e2e-results`

## 2. Mocks

- [x] 2.1 Fake OIDC provider (discovery, authorize redirect, token, userinfo) with error options
- [x] 2.2 `ApiMock`: ordered routes for `/rest/*` and `/api/*`, call recording, 501 + failure on unmocked calls
- [x] 2.3 Typed payload builders and default routes (`e2e/data`), server rule of providers per issuer
- [x] 2.4 Test fixture: deny-all for other hosts, PSP navigation recorder, IdP and API mocks

## 3. Scenarios

- [x] 3.1 Login per issuer, session reuse and expiry, IdP errors (`e2e/specs/auth.e2e.ts`)
- [x] 3.2 Schedules, terms, GET/POST PSP redirect, proposal, actions, partial amount, BNPL, sellers (`e2e/specs/payments/*.e2e.ts`, one business case per file)
- [x] 3.3 Legacy theme (`e2e/specs/payments/legacy/*.e2e.ts`)
- [x] 3.4 Providers per issuer (`e2e/specs/providers/*.e2e.ts`: per issuer, single provider, no provider)
- [x] 3.5 API, stay and CMS errors (`e2e/specs/errors.e2e.ts`)
- [x] 3.6 Routing, locale and confirmation (`e2e/specs/navigation.e2e.ts`)
- [x] 3.7 Payment options: billing address, card installments, pay by link, comments, donation, iframe, WeChat, HiPay
      PayPal button, back from the PSP, legacy options (`e2e/specs/payments/*.e2e.ts`, `e2e/specs/payments/legacy/`)

## 4. Tooling and CI

- [x] 4.1 `pnpm test:e2e` (root) and `test:e2e` (`packages/app`)
- [x] 4.2 GitLab CI job `e2e` (stage `test`, Playwright image, artifacts and JUnit report)
- [x] 4.3 `pnpm check`, `pnpm lint`, `pnpm fmt:check` and `CI=true pnpm test:e2e` pass
