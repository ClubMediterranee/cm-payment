import { defaultContent, mergeContent } from '../content/default';
import { CapsApiError, getErrorMessage, toFlowError } from './apiError';

describe('getErrorMessage', () => {
  it('returns the wording of the API error code', () => {
    const error = new CapsApiError('UNAVAILABLE_FLIGHT_SEAT', 409);

    expect(getErrorMessage(defaultContent, error)).toBe(
      defaultContent.errors.codes.UNAVAILABLE_FLIGHT_SEAT,
    );
  });

  it('uses the wording provided by the consumer', () => {
    const content = mergeContent(defaultContent, {
      errors: { codes: { PRICE_INAPPLICABLE: "Le prix n'est plus disponible." } },
    });

    expect(getErrorMessage(content, new CapsApiError('PRICE_INAPPLICABLE', 409))).toBe(
      "Le prix n'est plus disponible.",
    );
  });

  it('maps a new code as soon as the consumer provides its wording', () => {
    const content = mergeContent(defaultContent, {
      errors: { codes: { PAYMENT_ALREADY_DONE: 'This booking is already paid.' } },
    });

    expect(getErrorMessage(content, new CapsApiError('PAYMENT_ALREADY_DONE', 409))).toBe(
      'This booking is already paid.',
    );
    expect(content.errors.default).toBe(defaultContent.errors.default);
  });

  it('falls back on the default wording for an unknown code or a non API error', () => {
    const unknownCode = new CapsApiError('NEW_CODE', 409);

    expect(getErrorMessage(defaultContent, unknownCode)).toBe(defaultContent.errors.default);
    expect(getErrorMessage(defaultContent, new Error('boom'))).toBe(defaultContent.errors.default);
  });
});

describe('toFlowError', () => {
  it('builds the flow error sent to the host', () => {
    expect(toFlowError(defaultContent, new CapsApiError('INVALID_AMOUNT', 400))).toEqual({
      code: 'INVALID_AMOUNT',
      message: defaultContent.errors.codes.INVALID_AMOUNT,
    });
  });

  it('falls back on FLOW_ERROR when the error has no API code', () => {
    expect(toFlowError(defaultContent, new Error('boom'))).toEqual({
      code: 'FLOW_ERROR',
      message: defaultContent.errors.default,
    });
  });
});
