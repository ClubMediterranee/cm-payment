import { defaultContent } from '../content/default';
import { CapsApiError, getErrorMessage, toPaymentError } from './apiError';

describe('getErrorMessage', () => {
  it('returns the message of the server, already in the language of the user', () => {
    const error = new CapsApiError('INVALID_AMOUNT', 400, 'Le montant est incorrect.');

    expect(getErrorMessage(defaultContent, error)).toBe('Le montant est incorrect.');
  });

  it('falls back on the default wording without message from the server', () => {
    expect(getErrorMessage(defaultContent, new CapsApiError('TECHNICAL_ERROR', 502))).toBe(
      defaultContent.errors.default,
    );
  });

  it('falls back on the default wording for a non API error', () => {
    expect(getErrorMessage(defaultContent, new Error('boom'))).toBe(defaultContent.errors.default);
  });
});

describe('toPaymentError', () => {
  it('builds the payment error sent to the host', () => {
    const error = new CapsApiError('INVALID_AMOUNT', 400, 'Le montant est incorrect.');

    expect(toPaymentError(defaultContent, error)).toEqual({
      code: 'INVALID_AMOUNT',
      message: 'Le montant est incorrect.',
    });
  });

  it('falls back on TECHNICAL_ERROR when the error has no API code', () => {
    expect(toPaymentError(defaultContent, new Error('boom'))).toEqual({
      code: 'TECHNICAL_ERROR',
      message: defaultContent.errors.default,
    });
  });
});
