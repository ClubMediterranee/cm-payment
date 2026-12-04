import { providersByIssuer, route } from '../data/api';
import { expect, test } from '../fixtures';
import { reply } from '../mocks/api';
import {
  acceptTerms,
  chooseProvider,
  chooseSchedule,
  openPayment,
  paymentForm,
  paymentUrl,
  submitButton,
} from '../support/app';
import { captureForDocs, DOCS_TAG } from '../support/docs';

const capsError = (status: number, code: string, message: string) => ({
  status,
  json: { code, message },
});

const DEFAULT_ERROR = 'An error occurred, please try again later.';

const pay = async (page: import('@playwright/test').Page) => {
  await chooseSchedule(page, 'Pay in full today');
  await chooseProvider(page, 'Pay with PayPal');
  await acceptTerms(page);
  await submitButton(page).click();
};

test.describe('Payment API errors', () => {
  // The SDK retries a failing GET 3 times with a back-off (about 7 s) before showing its error.
  test.describe.configure({ timeout: 60_000 });

  const formError = (page: import('@playwright/test').Page) =>
    page.getByRole('alert').filter({ hasText: 'Unable to display the payment form' });

  test('providers 500: the form is replaced by an error and "Try again" recovers', async ({
    page,
    api,
  }) => {
    test.info().annotations.push({
      type: 'issue',
      description: 'openspec/changes/add-app-e2e-tests/design.md — "Try again" does not refetch',
    });
    test.fail(
      true,
      'Known bug: "Try again" resets the error boundary without refetching the failed query',
    );
    let failing = true;
    api.use(
      route.providers((request) =>
        failing
          ? capsError(500, 'TECHNICAL_ERROR', 'Providers are down')
          : providersByIssuer()(request),
      ),
    );
    await page.goto(paymentUrl());

    await expect(formError(page)).toBeVisible({ timeout: 20_000 });
    await expect(formError(page)).toContainText('Providers are down');

    failing = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(paymentForm(page)).toBeVisible({ timeout: 15_000 });
  });

  test('schedules 404: shows the server message', { tag: DOCS_TAG }, async ({ page, api }) => {
    api.use(route.schedules(capsError(404, 'BOOKING_NOT_PAYABLE', 'This booking cannot be paid')));
    await page.goto(paymentUrl());

    await expect(formError(page)).toContainText('This booking cannot be paid', { timeout: 20_000 });
    await captureForDocs(page, {
      screen: 'screen-page-paiement-erreurs',
      view: 'erreur-formulaire',
      zones: {
        'form-error': formError(page),
        'try-again': page.getByRole('button', { name: 'Try again' }),
      },
    });
  });

  test('action resolver timeout: shows the default message', async ({ page, api }) => {
    api.use(route.action({ abort: 'timedout' }));
    await page.goto(paymentUrl());

    await expect(formError(page)).toContainText(DEFAULT_ERROR, { timeout: 20_000 });
  });

  test('expired token at the API (401): the form is not shown', async ({ page, api }) => {
    api.use(route.action(capsError(401, 'UNAUTHORIZED', 'Your session has expired')));
    await page.goto(paymentUrl());

    await expect(formError(page)).toContainText('Your session has expired', { timeout: 20_000 });
  });

  test(
    'payment redirect 422: shows the server message and stays on the page',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      api.use(route.redirect(capsError(422, 'ALREADY_PAID', 'This booking is already paid')));
      await openPayment(page);
      await pay(page);

      await expect(page.getByText('This booking is already paid')).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-erreurs',
        view: 'erreur-paiement',
        zones: { 'payment-error': page.getByText('This booking is already paid') },
      });
      expect(pspNavigations).toEqual([]);
      await expect(submitButton(page)).toBeEnabled();
    },
  );

  test(
    'payment redirect 500 without a body: shows the default message',
    { tag: DOCS_TAG },
    async ({ page, api, pspNavigations }) => {
      api.use(route.redirect({ status: 500, body: '' }));
      await openPayment(page);
      await pay(page);

      await expect(page.getByText(DEFAULT_ERROR)).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-erreurs',
        view: 'erreur-paiement-defaut',
        zones: { 'payment-error': page.getByText(DEFAULT_ERROR) },
      });
      expect(pspNavigations).toEqual([]);
    },
  );

  test('payment redirect network failure: shows the default message', async ({
    page,
    api,
    pspNavigations,
  }) => {
    api.use(route.redirect({ abort: 'failed' }));
    await openPayment(page);
    await pay(page);

    await expect(page.getByText(DEFAULT_ERROR)).toBeVisible();
    expect(pspNavigations).toEqual([]);
  });
});

test.describe('Stay errors', () => {
  // The stay query throws to the app error boundary, which shows the server message: the "stay unavailable" wording of
  // the payment page is never reached (see the change design.md).
  test(
    'unknown booking (404): shows the server message instead of the form',
    { tag: DOCS_TAG },
    async ({ page, api }) => {
      api.use(route.booking(capsError(404, 'NOT_FOUND', 'Booking not found')));
      await page.goto(paymentUrl({ id: '999' }));

      await expect(page.getByRole('heading', { name: 'Booking not found' })).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-erreurs',
        view: 'sejour-introuvable',
        zones: { 'stay-error': page.getByRole('heading', { name: 'Booking not found' }) },
      });
      await expect(paymentForm(page)).toHaveCount(0);
      expect(api.callsTo(/^\/rest\/action_resolver/)).toEqual([]);
    },
  );

  test(
    'unknown proposal (404): shows the server message instead of the form',
    { tag: DOCS_TAG },
    async ({ page, api }) => {
      api.use(route.proposal(capsError(404, 'NOT_FOUND', 'Proposal not found')));
      await page.goto(paymentUrl({ type: 'proposal', id: '999' }));

      await expect(page.getByRole('heading', { name: 'Proposal not found' })).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-erreurs',
        view: 'proposition-introuvable',
        zones: { 'stay-error': page.getByRole('heading', { name: 'Proposal not found' }) },
      });
      await expect(paymentForm(page)).toHaveCount(0);
    },
  );

  test(
    'stay API down (500 without body): shows the generic error',
    { tag: DOCS_TAG },
    async ({ page, api }) => {
      api.use(route.booking({ status: 500, body: '' }));
      await page.goto(paymentUrl());

      await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
      await captureForDocs(page, {
        screen: 'screen-page-paiement-erreurs',
        view: 'sejour-indisponible',
        zones: { 'stay-error': page.getByRole('heading', { name: 'Something went wrong' }) },
      });
    },
  );
});

test.describe('CMS content errors', () => {
  test('content 500: the default wording is used', async ({ page, api }) => {
    api.use(route.content({ status: 500, json: {} }));
    await openPayment(page);

    await expect(page.getByRole('heading', { name: 'Payment', exact: true })).toBeVisible();
  });

  test('invalid content: the default wording is used', async ({ page, api }) => {
    api.use(route.content(reply({ app: { payment: { title: 42 } } })));
    await openPayment(page);

    await expect(page.getByRole('heading', { name: 'Payment', exact: true })).toBeVisible();
  });
});
