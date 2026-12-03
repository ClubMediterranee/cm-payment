## Context

The server reads the provider configuration per issuer type (`PaymentConfigService.getPaymentProvidersConfig({
locale, issuerType })`, from the CMS) and drops manual providers for GM (`PaymentProvidersService.isValidConnectionType`).
The SDK shows the contact choice only when the chosen provider has `configuration.requires_contact_choice`
(`useContactChoice`), and mounts `ContactChoice` only for GO and PARTNERS (`GLOBAL_CAPS_SETTINGS.components`). The
E2E mock only emulated the manual filter and served PayPal to every issuer.

### What the CMS data says (Directus, 2026-12-03)

Read from the Directus collections `caps_providers`, `caps_provider_configurations` and `caps_configurations` (the
connector available in the session pointed at `cms.api.clubmed`; the staging one could not be loaded, to re-check on
staging):

- The provider list itself comes from the Club Med API (`/v1/payment_providers`, called with the issuer's
  credentials); the CMS only adds per provider and locale the allowed actions, the activation window, the user agent
  rule and `requires_contact_choice`.
- `requires_contact_choice` is a list of issuers, set only on the VoxPay pay-by-link family (`EVOXPAY`,
  `EVOXPAYCXO`, `EVOXPAYCYBS`, `EVOXPAYGC`, `EVOXPAYIZC`, `EVOXPAYPIX`, `EVOXPAYPP`, `EVOXPAYSCT`,
  `EVOXPAYSTRIPE`): `['GO', 'PARTNERS']` for every locale (`*`), `['GO']` only for `EVOXPAYCYBS` in en-MY, en-SG and
  en-TH. The HiPay family (`MHIPAY`, `MHIPAYPP`, `EHIPAYBNPL`…) never has it.
- `is_paypal_button_enabled` is only turned on for GM (de-DE override).

## Decisions

- **D1 — One catalogue per profile.** `GM_PROVIDERS` (HiPay PayPal `MHIPAYPP`, Alipay `EALIPAY`) and
  `SELLER_PROVIDERS` (VoxPay card `EVOXPAY`, VoxPay SEPA transfer `EVOXPAYSCT`, both with the contact choice).
  `providersByIssuer({ gm, seller }, bnpl)` answers the list of the profile read from `x-issuer-type`, keeping the
  server's manual filter for GM. A spec overrides only the profile it opens.
- **D2 — Folders per profile.** `specs/gm/**` holds the GM journeys (the former `specs/payments/**` minus the seller
  ones, legacy theme in `gm/legacy/`); `specs/seller/**` holds `go`, `partners` and `contact-choice` (plus its legacy
  variant). `auth`, `errors`, `navigation` and `providers/**` cover every issuer and stay at the root.
- **D3 — Seller helper.** `payAsSeller(page, provider, contact)` picks the provider, checks the contact choice is
  shown, picks the contact (email by default), accepts the terms and submits. Seller specs assert `template_id`.
- **D4 — No PayPal for sellers.** The "call disabled for a non-card provider" case uses the seller bank transfer
  instead of a PayPal-like provider.

## Risks / Trade-offs

- The seller catalogue keeps two VoxPay providers (card, SEPA transfer), representative of the family, not exhaustive.
  VoxPay also has a PayPal link (`EVOXPAYPP`) configured for sellers; following the review (PayPal is a GM payment
  method), it is left out of the seller journeys — « à confirmer » with the payment team.
- The data was read on the production CMS: « à confirmer » on staging once its connector is loaded.
- Moving files changes the test paths (CI reports, KB captures): the KB branch must be regenerated.
