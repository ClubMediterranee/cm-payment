## 1. Fixtures and helpers

- [x] 1.1 Split `PROVIDERS` into `GM_PROVIDERS` and `SELLER_PROVIDERS` (`requires_contact_choice`) in `e2e/data/api.ts`
- [x] 1.2 Make `providersByIssuer` answer the catalogue of the `x-issuer-type` profile (`{ gm, seller }`)
- [x] 1.3 Add `payAsSeller` to `e2e/support/app.ts` and mark `payWithPaypal` as GM only

## 2. Specs per profile

- [x] 2.1 Move the GM journeys to `e2e/specs/gm/` (legacy theme in `gm/legacy/`) and adapt their provider overrides
- [x] 2.2 Move the seller journeys to `e2e/specs/seller/` (`go`, `partners`, `contact-choice`, `legacy/contact-choice`)
- [x] 2.3 Make every seller payment go through the contact choice and assert `template_id`, without PayPal
- [x] 2.4 Update `providers/per-issuer.e2e.ts`: GM sees PayPal and no contact choice, sellers see their catalogue and
      the contact choice, never PayPal

## 3. Verification

- [x] 3.1 `pnpm lint`, `pnpm check` and `pnpm fmt:check` pass
- [x] 3.2 `pnpm test:e2e` passes
- [x] 3.3 `openspec validate restructure-app-e2e-by-profile --strict` passes
