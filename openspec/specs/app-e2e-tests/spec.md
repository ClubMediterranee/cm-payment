# app-e2e-tests Specification

## Purpose

Playwright end-to-end tests of the CAPS web app (`packages/app/e2e`): every login, payment, option, error and
navigation journey runs headless in a real browser against the Vite dev server, with all outgoing calls (CAPS REST
API, Club Med API, CMS content, OIDC identity providers) mocked by typed fixtures, so the suite is offline and
deterministic locally and in CI.

## Requirements

### Requirement: Login journeys are covered

The E2E suite SHALL cover the OIDC login of each issuer and its failures.

#### Scenario: Login per issuer

- **WHEN** a GM, GO or PARTNERS booking is opened without a session
- **THEN** the issuer's IdP (GO for PARTNERS) is called with the authorization code flow, PKCE, scope `openid profile email clubmed`, `redirect_uri` `/<issuer>/signin_redirect` and the locale, then the original URL is reopened and every API call carries the bearer token, `x-issuer-type` and the issuer's API key

#### Scenario: GM customer

- **WHEN** a GM booking is paid after login
- **THEN** the customer is the id_token subject, never the `customer_id` query parameter

#### Scenario: Anonymous GM proposal

- **WHEN** a GM proposal is opened
- **THEN** no login happens and calls use the GM "BE" API key without a bearer token

#### Scenario: Seller proposal

- **WHEN** a GO or PARTNERS proposal is opened
- **THEN** the seller login is required

#### Scenario: Session reuse and expiry

- **WHEN** another payment is opened with a valid, then an expired session
- **THEN** the valid session is reused and the expired one starts a new login

#### Scenario: IdP errors

- **WHEN** the IdP denies the authorization, the token exchange fails or the discovery is unavailable
- **THEN** no payment call is made and no form is shown

### Requirement: Payment journeys are covered

The E2E suite SHALL cover each way to pay from the web app up to the redirect to the PSP.

#### Scenario: Schedules

- **WHEN** a booking offers a full payment and a deposit, or a single schedule
- **THEN** the chosen (or preselected) amount is paid, the balance schedule is shown and the providers appear once a schedule is chosen

#### Scenario: Terms of sale

- **WHEN** the customer pays without accepting the terms and conditions of sale
- **THEN** an error is shown and no payment is created

#### Scenario: Redirect to the PSP

- **WHEN** the payment redirect answers a GET or a POST redirect
- **THEN** the browser navigates to the PSP with the expected method and form fields, asserted and never followed

#### Scenario: Actions

- **WHEN** each `action` (`PAYMENT_CART`, `PAYMENT_RESA`, `PAYMENT_OPTION`, `PAYMENT_SOLDE`, `PAYMENT_UPGRADE_ROOM`, `PAYMENT_SERVICES_IN_OPTION`) is in the URL, or none
- **THEN** it is forwarded to the resolver, providers, schedules and payment, or the resolved action is used

#### Scenario: Free amount

- **WHEN** the action is `PAYMENT_PARTIAL`
- **THEN** a valid amount is paid, 0 and an amount above the remaining total plus the overpayment allowance are rejected, and an overpayment asks for a confirmation (confirm or cancel)

#### Scenario: Buy now, pay later

- **WHEN** Oney is eligible, above its maximum amount, or simulated in the legacy theme
- **THEN** it is offered and paid with, hidden, or its simulation is requested with the amount

#### Scenario: Sellers

- **WHEN** a GO or PARTNERS seller pays with a provider of the seller catalogue
- **THEN** the contact choice is made and the seller parameters of the URL, or the PARTNERS `salesman_id` claim, are forwarded to the payment with the `template_id`

#### Scenario: Providers per issuer

- **WHEN** the server returns the providers configured for the issuer
- **THEN** GM sees its catalogue (PayPal included, never a manual provider, no contact choice), GO and PARTNERS see the seller catalogue (manual providers included, never PayPal, with the contact choice); a single provider needs no choice; no provider leaves no way to pay

#### Scenario: Legacy theme

- **WHEN** the configuration selects the legacy theme
- **THEN** the full amount and first provider are preselected, the deposit can be chosen and the payment redirects

#### Scenario: Proposal

- **WHEN** a GM proposal is paid
- **THEN** the payment is created for the proposal

### Requirement: Payment options are covered

The E2E suite SHALL cover the optional blocks of the payment form, turned on by the feature flips of
`/rest/payment_config` or by the settings of the chosen provider, in both themes.

#### Scenario: Billing address

- **WHEN** the chosen provider asks for the billing address
- **THEN** the fields of the country schema are shown, filled with the main traveler (or prefilled in the legacy theme), required before paying, reloaded on a country change and sent with the payment

#### Scenario: Card installments

- **WHEN** the card provider has several payment conditions
- **THEN** the card type, then the number of installments, must be chosen and the chosen condition is sent

#### Scenario: Pay by link

- **WHEN** a seller pays with a provider requiring a contact choice
- **THEN** the link is sent by email (default), SMS or, on a call for a credit card only, by phone, with the customer contact and the call reference

#### Scenario: Comments and donation

- **WHEN** the comments or the donation (booking action `PAYMENT_RESA`) are turned on
- **THEN** the comment and the confirmed donation, whose terms must be accepted, are sent; the donation is not offered for another action nor with a buy now, pay later provider

#### Scenario: Integration modes

- **WHEN** the provider is displayed in an iframe, is WeChat Pay or is PayPal with the HiPay button turned on
- **THEN** the PSP form is loaded in the page once the form is valid and its messages are followed; the WeChat QR code is shown until the payment status is no longer pending; the PayPal button pays with the authorized order

#### Scenario: Back from the PSP

- **WHEN** the page is shown again from the back/forward cache
- **THEN** the payment loader is hidden

#### Scenario: Legacy theme options

- **WHEN** the configuration selects the legacy theme or has no theme
- **THEN** the free amount, the proposal, the billing address, the contact choice, the donation and the comments behave as in the current theme

### Requirement: Error and navigation journeys are covered

The E2E suite SHALL cover API errors, routing, locale and the confirmation page.

#### Scenario: Payment form errors

- **WHEN** the resolver, providers or schedules fail (5xx, 4xx with a message, timeout, 401)
- **THEN** the form is replaced by an error showing the server or default message, and "Try again" recovers

#### Scenario: Payment redirect errors

- **WHEN** the payment redirect fails (4xx with a message, 5xx without body, network failure)
- **THEN** the message is shown, the customer stays on the form and no navigation happens

#### Scenario: Unknown stay

- **WHEN** the booking or proposal is unknown or the stay API is down
- **THEN** an error is shown instead of the form

#### Scenario: CMS content

- **WHEN** the CMS wording is unavailable, invalid, partial or complete
- **THEN** the default wording is used unless the complete wording is provided

#### Scenario: Routing

- **WHEN** an unknown page, a URL without `callback_url` or with an invalid locale, or an unknown issuer is opened
- **THEN** not found, invalid parameters or an error is shown without signing in; the header back link goes to `back_url`

#### Scenario: Locale

- **WHEN** a locale is given, changed or missing
- **THEN** it is sent to the API and the IdP, formats the stay, reloads the CMS wording, and defaults to the browser language

#### Scenario: Confirmation

- **WHEN** the confirmation page is opened for a validated or failed payment, by GM, a GO or a PARTNERS seller, with CMS wording
- **THEN** the status (any status but OK is a failure), booking and amount formatted in the payment locale and currency are shown, with the seller login for GO and PARTNERS

#### Scenario: Known defects

- **WHEN** a journey does not behave as specified
- **THEN** its scenario is an expected failure stating the reason, so that it flips once the defect is fixed

### Requirement: The suite is isolated from the network

The E2E suite SHALL answer every CAPS API (`/rest/*`), Club Med API (`/api/*`), CMS content and identity provider
call with mocks typed after the generated API types, and SHALL abort any other outgoing request. It SHALL never use a
real credential nor reach a real PSP, IdP, staging or production host.

#### Scenario: Unmocked API call

- **WHEN** the app calls a `/rest/*` or `/api/*` endpoint no mock answers
- **THEN** the call gets a 501 and the scenario fails, naming the call

#### Scenario: Third-party request

- **WHEN** the page requests a host other than `localhost` or the fake `*.e2e.test` hosts (fonts, CDN, PSP scripts)
- **THEN** the request is aborted

#### Scenario: Redirect to the PSP

- **WHEN** the payment redirects to the PSP
- **THEN** the navigation request (method, URL, form fields) is recorded for assertions and aborted

### Requirement: The suite runs locally and in CI

The suite SHALL run with `pnpm test:e2e` from the repository root, starting the app with `APP_ENV_LEVEL=e2e`, and in
a GitLab CI job of the `test` stage that publishes the HTML report, the JUnit report and the traces of failures.

#### Scenario: Local run

- **WHEN** a developer runs `pnpm test:e2e`
- **THEN** the Vite dev server starts (or is reused) and every scenario runs headless in Chromium

#### Scenario: CI run

- **WHEN** the `build` workflow runs
- **THEN** the `e2e` job runs the suite with retries and `forbidOnly`, and keeps `packages/app/e2e-results/` as artifacts

### Requirement: Scenarios follow the issuer profiles

The E2E suite SHALL organise its payment scenarios by issuer profile (GM, sellers GO and PARTNERS) and give each
profile the provider catalogue of its configuration: PayPal and the other redirect providers for GM, providers
requiring a contact choice for sellers.

#### Scenario: GM journeys

- **WHEN** a GM payment journey is tested (`e2e/specs/gm/`)
- **THEN** it uses the GM catalogue, may pay with PayPal and never shows the contact choice

#### Scenario: Seller journeys

- **WHEN** a GO or PARTNERS payment journey is tested (`e2e/specs/seller/`)
- **THEN** it uses the seller catalogue, never offers PayPal and goes through the contact choice, whose `template_id` is sent with the payment
