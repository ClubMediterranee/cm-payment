## Why

The review of the E2E suite (Jérôme Bueno) found that its scenarios do not follow the business profiles: they were
written by reverse engineering the code, so PayPal (`payWithPaypal`) shows up in every journey, sellers included,
while it is a GM-only payment method, and the seller journeys skip the contact choice that every seller payment goes
through.

## What Changes

- Split the provider fixtures by profile: a GM catalogue (PayPal, Alipay: redirect providers, no contact choice) and
  a seller catalogue for GO and PARTNERS (card and bank transfer, each with `requires_contact_choice`, no PayPal). The
  providers mock answers the catalogue of the `x-issuer-type` header, as the server reads the provider configuration
  per issuer type.
- Organise the specs by profile: `e2e/specs/gm/` (GM payments and options, legacy theme included) and
  `e2e/specs/seller/` (GO, PARTNERS and the contact choice); login, errors, navigation and the per-issuer provider
  checks stay transverse.
- Make every seller payment go through the contact choice (shared `payAsSeller` helper) and assert the
  `template_id` sent; keep `payWithPaypal` for GM journeys only.

## Capabilities

### New Capabilities

### Modified Capabilities

- `app-e2e-tests`: the scenarios follow the issuer profiles (GM, sellers).

## Impact

`packages/app/e2e` only (fixtures, helpers, specs moved and adapted). No change to the app, the SDK or the server. The
KB documents generated from the suite (branch `docs-kb-e2e-journeys`) must be regenerated afterwards.
