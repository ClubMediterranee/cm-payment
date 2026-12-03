import type {
  OverpaymentAllowanceOutputModel,
  PaymentConfig,
  PaymentProvidersControllerGetPaymentProviders200,
  PaymentRedirectRequestResult,
  PaymentScheduleOutputModel,
  ResolvedActionModel,
} from '../../../sdk/src/__generated__/bff/index.schemas';
import type {
  ClientSchemaModel,
  CountriesModel,
  PaymentStatusModel,
  ProfileModelV2,
} from '../../../sdk/src/__generated__/index.schemas';
import type {
  CustomerBookingModelV3,
  ProductV2Model,
  ProposalResponseModelV1,
} from '../../src/__generated__/index';
import type { Request } from '@playwright/test';

import { type ApiRoute, type MockHandler, type MockReply, reply } from '../mocks/api';

type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

export type Provider =
  PaymentProvidersControllerGetPaymentProviders200['payment_providers'][number];
export type BnplProvider =
  PaymentProvidersControllerGetPaymentProviders200['buy_now_pay_later_providers'][number];
export type ProvidersResponse = PaymentProvidersControllerGetPaymentProviders200;
export type Schedule = PaymentScheduleOutputModel;

/** The browser date of every test (`page.clock.setFixedTime`): before the 2027 stays and deadlines of the fixtures. */
export const E2E_NOW = new Date('2027-01-15T10:00:00+01:00');

export const BOOKING_ID = '1234567';
export const PROPOSAL_ID = '7654321';
export const PRODUCT_ID = 'CHAC';
export const PSP_URL = 'https://psp.e2e.test/pay';
export const CALLBACK_URL = 'https://www.clubmed.e2e.test/payment/callback';

/** A REDIRECT provider (PSP hosted page), like the Storybook mocks. */
export const redirectProvider = (
  id: string,
  description: string,
  overrides: Partial<Provider> = {},
): Provider =>
  ({
    id,
    label: description,
    description,
    connection_type: 'E-commerce',
    category_payment_method: 'Paypal',
    billing_address_form: false,
    required_delay_before_departure: 0,
    configuration: { display_type: 'redirect', settings: {} },
    payment_conditions: {},
    ...overrides,
  }) as Provider;

/** A manual provider (bank transfer, cheque…): the server returns them to sellers (GO, PARTNERS) only. */
export const manualProvider = (id: string, description: string): Provider =>
  redirectProvider(id, description, {
    connection_type: 'Manual',
    category_payment_method: 'BankTransfer',
  } as Partial<Provider>);

export const oneyProvider = (maxAmount = 600000): BnplProvider =>
  ({
    ...redirectProvider('EHIPAYBNPL', 'Oney'),
    // The server lists a provider in `buy_now_pay_later_providers` only for this category.
    category_payment_method: 'BuyNowPayLater',
    configuration: {
      display_type: 'redirect',
      settings: { max_amount: maxAmount, script_url: 'https://oney.e2e.test/script.js' },
    },
  }) as BnplProvider;

/**
 * A pay-by-link provider of the sellers (VoxPay family, `EVOXPAY*`): the CMS configures it with
 * `requires_contact_choice: ['GO', 'PARTNERS']`, so the seller chooses how the customer receives the payment link.
 */
export const sellerProvider = (
  id: string,
  description: string,
  category: 'CreditCard' | 'BankTransfer',
): Provider =>
  redirectProvider(id, description, {
    category_payment_method: category,
    configuration: { display_type: 'redirect', settings: {}, requires_contact_choice: true },
  } as Partial<Provider>);

/**
 * The catalogue of the GM (Club Med customer): e-commerce providers paid on the PSP page (HiPay PayPal, Alipay), never
 * a contact choice. PayPal is a GM-only payment method.
 */
export const GM_PROVIDERS = {
  paypal: redirectProvider('MHIPAYPP', 'Pay with PayPal'),
  alipay: redirectProvider('EALIPAY', 'Pay with Alipay'),
};

/**
 * The catalogue of the sellers (GO, PARTNERS): pay-by-link providers (VoxPay card and SEPA transfer), each requiring
 * the contact choice. No PayPal.
 */
export const SELLER_PROVIDERS = {
  card: sellerProvider('EVOXPAY', 'Send a card payment link', 'CreditCard'),
  transfer: sellerProvider('EVOXPAYSCT', 'Send a bank transfer link', 'BankTransfer'),
};

export const SCHEDULES = {
  full: { amount: 2000, currency: 'EUR' } satisfies Schedule,
  deposit: { amount: 500, deadline: '20271031', balance: 1500, currency: 'EUR' } satisfies Schedule,
};

export const paymentConfig = (
  theme: 'current' | 'legacy' = 'current',
  featureFlips: PaymentConfig['feature_flips'] = {},
): PaymentConfig => ({
  feature_flips: featureFlips,
  settings: { theme },
});

/** A credit card provider redirecting to the PSP; `overrides` turn on its options (billing address, installments…). */
export const cardProvider = (overrides: DeepPartial<Provider> = {}): Provider =>
  redirectProvider('CARD', 'Pay by card', {
    category_payment_method: 'CreditCard',
    ...overrides,
    configuration: {
      display_type: 'redirect',
      settings: {},
      ...(overrides.configuration as object),
    },
  } as Partial<Provider>);

/** Card types, each with its payment conditions (1x, 3x…), as returned in `payment_conditions`. */
export const CARD_INSTALLMENTS = {
  Visa: [
    { id: 'visa-1x', payment_count: 1 },
    { id: 'visa-3x', payment_count: 3 },
  ],
  Mastercard: [
    { id: 'mc-1x', payment_count: 1 },
    { id: 'mc-4x', payment_count: 4 },
  ],
};

/** The billing address JSON schema of a country (`/api/v3/schemas/billing/{country}`). */
export const billingSchema = (): DeepPartial<ClientSchemaModel> =>
  ({
    title: 'Billing Address Schema',
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: 'billing-address-fr',
    type: 'object',
    additionalProperties: false,
    required: ['attendee', 'address'],
    properties: {
      attendee: {
        type: 'object',
        required: ['first_name', 'last_name'],
        properties: {
          first_name: { type: 'string', maxLength: 50 },
          last_name: { type: 'string', maxLength: 50 },
        },
      },
      address: {
        type: 'object',
        required: ['street', 'city', 'zip_code', 'country_code'],
        properties: {
          street: { type: 'string', maxLength: 100 },
          city: { type: 'string', maxLength: 50 },
          zip_code: { type: 'string', maxLength: 5, pattern: '^[0-9]{5}$' },
          country_code: { type: 'string', enum: ['FR', 'BE'] },
        },
      },
    },
  }) as DeepPartial<ClientSchemaModel>;

export const COUNTRIES: CountriesModel = [
  { id: 'FR', label: 'France' },
  { id: 'BE', label: 'Belgique' },
] as CountriesModel;

/** The GM profile (`/api/v2/customers/{id}/profile`), used to prefill the billing address and the contact. */
export const profile = (overrides: DeepPartial<ProfileModelV2> = {}) =>
  ({
    first_name: 'Jeanne',
    last_name: 'Martin',
    email: 'jeanne.martin@example.test',
    phones: [{ number: '+33612345678' }],
    address: { street: '1 rue de la Paix', city: 'Paris', zip_code: '75002', country_code: 'FR' },
    ...overrides,
  }) as DeepPartial<ProfileModelV2>;

export const booking = (overrides: DeepPartial<CustomerBookingModelV3> = {}) =>
  ({
    id: BOOKING_ID,
    stays: [
      {
        product_id: PRODUCT_ID,
        resort_arrival_date: '2027-12-12',
        resort_leaving_date: '2027-12-19',
        attendees: [{ adults_count: 2, children_count: 1 }],
      },
    ],
    ...overrides,
  }) as DeepPartial<CustomerBookingModelV3>;

export const proposal = (overrides: DeepPartial<ProposalResponseModelV1> = {}) =>
  ({
    id: PROPOSAL_ID,
    product_id: PRODUCT_ID,
    resort_arrival_date: '2027-12-12',
    resort_departure_date: '2027-12-19',
    households: [{ attendees: [{}, {}] }],
    ...overrides,
  }) as DeepPartial<ProposalResponseModelV1>;

export const product = (): DeepPartial<ProductV2Model> => ({
  id: PRODUCT_ID,
  title: 'Chamonix Mont-Blanc',
  full_title: 'Club Med Chamonix Mont-Blanc',
  destination: { countries: [{ label: 'France' }] } as DeepPartial<ProductV2Model['destination']>,
});

export const redirectResult = (
  overrides: Partial<PaymentRedirectRequestResult['redirect']> = {},
): PaymentRedirectRequestResult => ({
  redirect: { url: PSP_URL, method: 'GET', ...overrides },
});

/** Routes to the CAPS endpoints, by name, so a test can override one: `api.use(route.schedules(reply([])))`. */
export const route = {
  config: (handler: MockHandler<PaymentConfig>): ApiRoute => ({
    path: /^\/rest\/payment_config$/,
    handler,
  }),
  content: (handler: MockHandler<Record<string, unknown>>): ApiRoute => ({
    path: /^\/rest\/payment_content$/,
    handler,
  }),
  action: (handler: MockHandler<ResolvedActionModel>): ApiRoute => ({
    path: /^\/rest\/action_resolver\/(booking|proposal)\/(\d+)$/,
    handler,
  }),
  providers: (handler: MockHandler<ProvidersResponse>): ApiRoute => ({
    path: /^\/rest\/payment_providers\/(booking|proposal)\/(\d+)$/,
    handler,
  }),
  schedules: (handler: MockHandler<Schedule[]>): ApiRoute => ({
    path: /^\/rest\/payment_schedules\/(booking|proposal)\/(\d+)$/,
    handler,
  }),
  overpayment: (handler: MockHandler<OverpaymentAllowanceOutputModel>): ApiRoute => ({
    path: /^\/rest\/payment_schedules\/booking\/(\d+)\/overpayment_allowance$/,
    handler,
  }),
  simulation: (handler: MockHandler): ApiRoute => ({
    path: /^\/rest\/payment_providers\/([A-Z]+)\/simulation$/,
    handler,
  }),
  redirect: (handler: MockHandler<PaymentRedirectRequestResult>): ApiRoute => ({
    method: 'POST',
    path: /^\/rest\/payment_redirect$/,
    handler,
  }),
  booking: (handler: MockHandler): ApiRoute => ({
    path: /^\/api\/v3\/customers\/(\d+)\/bookings\/(\d+)$/,
    handler,
  }),
  proposal: (handler: MockHandler): ApiRoute => ({
    path: /^\/api\/v2\/proposals\/(\d+)$/,
    handler,
  }),
  product: (handler: MockHandler): ApiRoute => ({
    path: /^\/api\/v2\/products\/([A-Z0-9]+)$/,
    handler,
  }),
  billingSchema: (handler: MockHandler): ApiRoute => ({
    path: /^\/api\/v3\/schemas\/billing\/([A-Za-z_-]+)$/,
    handler,
  }),
  countries: (handler: MockHandler<CountriesModel>): ApiRoute => ({
    path: /^\/api\/v0\/countries$/,
    handler,
  }),
  profile: (handler: MockHandler): ApiRoute => ({
    path: /^\/api\/v2\/customers\/(\d+)\/profile$/,
    handler,
  }),
  paymentStatus: (handler: MockHandler<DeepPartial<PaymentStatusModel>>): ApiRoute => ({
    path: /^\/api\/v0\/payments\/([^/]+)\/status$/,
    handler,
  }),
};

/** The providers configured for each profile; a spec overrides only the profile it opens. */
export type ProvidersByProfile = { gm?: Provider[]; seller?: Provider[] };

/**
 * Emulates `PaymentProvidersService`: the catalogue depends on the issuer of the `x-issuer-type` header (GM, or a
 * seller: GO, PARTNERS), and manual providers (bank transfer at the agency…) are never offered to the GM.
 */
export const providersByIssuer =
  (
    {
      gm = Object.values(GM_PROVIDERS),
      seller = Object.values(SELLER_PROVIDERS),
    }: ProvidersByProfile = {},
    bnpl: BnplProvider[] = [],
  ): ((request: Request) => MockReply<ProvidersResponse>) =>
  (request) => {
    const isGm = (request.headers()['x-issuer-type'] ?? 'GM') === 'GM';
    return reply({
      payment_providers: isGm
        ? gm.filter((provider) => provider.connection_type !== 'Manual')
        : seller,
      buy_now_pay_later_providers: bnpl,
    });
  };

/** A booking (or proposal) payable in full or with a deposit, from the catalogue of the issuer's profile. */
export const defaultRoutes = (): ApiRoute[] => [
  route.config(reply(paymentConfig('current'))),
  route.content(reply({})),
  route.action(reply({ action: 'PAYMENT_OPTION' })),
  route.providers(providersByIssuer()),
  route.schedules(reply([SCHEDULES.full, SCHEDULES.deposit])),
  route.overpayment(reply({ amount: 0 })),
  route.redirect(reply(redirectResult())),
  route.booking(reply(booking())),
  route.proposal(reply(proposal())),
  route.product(reply(product())),
  route.billingSchema(reply(billingSchema())),
  route.countries(reply(COUNTRIES)),
  route.profile(reply(profile())),
];
