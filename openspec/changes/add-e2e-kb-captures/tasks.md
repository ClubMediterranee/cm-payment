## 1. Captures

- [x] 1.1 Add `captureForDocs()`, `blockOf()` and `DOCS_TAG` (`packages/app/e2e/support/docs.ts`), no-op without `E2E_DOCS`
- [x] 1.2 Tag and capture 14 scenarios, per issuer profile: GM (`specs/gm`: payment form, deposit, free amount, overpayment, billing address, WeChat QR), seller (`specs/seller/contact-choice`: link by email, by SMS, payment by phone during a call), every issuer (form and payment errors, unknown stay, confirmation validated and failed)
- [x] 1.3 Add `test:e2e:docs` (root and app) and git-ignore `packages/app/e2e-docs`

## 2. Knowledge base

- [x] 2.1 Write the screen drafts `screen-page-paiement` and `screen-confirmation-paiement`
- [x] 2.2 Add the builder and uploader `e2e/docs/build-kb-screens.ts` (`docs:kb-screens`)
- [x] 2.3 Propose the screens, journeys and known issues in `caps` (!5) and the Directus architecture in `cms-api` (!1)

## 3. Skill and checks

- [x] 3.1 Add the project skill `update-caps-kb`
- [x] 3.2 Rebase on the E2E suite organised by issuer profile (`specs/gm`, `specs/seller`) and regenerate the captures, the screens and the journeys (GM / vendeur)
- [x] 3.3 `pnpm test:e2e:docs` and `pnpm test:e2e` pass; `pnpm check`, `pnpm lint`, `pnpm fmt:check` pass

## 4. Split the payment page and complete the coverage

- [x] 4.1 Lighten the captures (JPEG quality 60) and make the builder refuse a document above 950 KB (KB rendering limit 1 MB)
- [x] 4.2 Split the screen drafts: `screen-page-paiement` (GM), `-options`, `-psp`, `-vendeur`, `-erreurs`, `-ancien-theme`
- [x] 4.3 Capture the uncovered scenarios: single schedule and provider, no provider, terms not accepted, card installments, Oney, donation, comments, PayPal button, iframe, invalid parameters, login error, GO and PARTNERS seller, legacy theme (GM and seller)
- [x] 4.4 Update the journeys (view links, OIDC GM / OIDC GO, options) and add the options journey, in proposal caps !6
- [x] 4.5 Upload the screens to caps !6 (dry run, then for real) and check each KB page opens
- [x] 4.6 `pnpm test:e2e:docs`, `pnpm test:e2e`, `pnpm check`, `pnpm lint`, `pnpm fmt:check` pass

## 5. Capture every screen variant of the journeys

- [x] 5.1 Capture the remaining variants: validation messages (free amount, donation terms, billing address), intermediate states (schedule to choose, greyed submit, loader), error variants (default message, unknown proposal, stay API down, unknown page), phone disabled for a transfer, seller confirmation, legacy deposit, free amount, proposal, billing address, Oney and donation
- [x] 5.2 Add the screens `screen-page-paiement-validations` and `screen-page-paiement-ancien-theme-options`, and describe the new views in the other drafts (each under 950 KB)
- [x] 5.3 Add `--screens` to the builder to send only the changed screens; upload them to caps !8 (dry run, then for real)
- [x] 5.4 `pnpm test:e2e:docs`, `pnpm test:e2e`, `pnpm check`, `pnpm lint`, `pnpm fmt:check` pass
