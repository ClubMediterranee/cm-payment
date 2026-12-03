## ADDED Requirements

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

## MODIFIED Requirements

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
