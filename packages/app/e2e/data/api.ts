import type {
  OverpaymentAllowanceOutputModel,
  PaymentConfig,
  PaymentProvidersControllerGetPaymentProviders200,
  PaymentRedirectRequestResult,
  PaymentScheduleOutputModel,
  ResolvedActionModel,
} from '../../../sdk/src/__generated__/bff/index.schemas';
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
    category_payment_method: 'CreditCard',
    configuration: {
      display_type: 'redirect',
      settings: { max_amount: maxAmount, script_url: 'https://oney.e2e.test/script.js' },
    },
  }) as BnplProvider;

export const PROVIDERS = {
  paypal: redirectProvider('PAYPAL', 'Pay with PayPal'),
  alipay: redirectProvider('ALIPAY', 'Pay with Alipay'),
  transfer: manualProvider('TRANSFER', 'Pay by bank transfer'),
};

export const SCHEDULES = {
  full: { amount: 2000, currency: 'EUR' } satisfies Schedule,
  deposit: { amount: 500, deadline: '20271031', balance: 1500, currency: 'EUR' } satisfies Schedule,
};

export const paymentConfig = (theme: 'current' | 'legacy' = 'current'): PaymentConfig => ({
  feature_flips: {},
  settings: { theme },
});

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
};

/**
 * Emulates the server rule of `PaymentProvidersService`: the eligible providers depend on the `x-issuer-type`
 * header, manual ones (bank transfer…) being for sellers only.
 */
export const providersByIssuer =
  (
    providers: Provider[] = Object.values(PROVIDERS),
    bnpl: BnplProvider[] = [],
  ): ((request: Request) => MockReply<ProvidersResponse>) =>
  (request) => {
    const isSeller = request.headers()['x-issuer-type'] !== 'GM';
    return reply({
      payment_providers: providers.filter(
        (provider) => isSeller || provider.connection_type !== 'Manual',
      ),
      buy_now_pay_later_providers: bnpl,
    });
  };

/** A booking (or proposal) payable in full or with a deposit, by PayPal or Alipay (plus bank transfer for sellers). */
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
];
