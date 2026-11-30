import { describe, expect, it } from 'vitest';

import { TECHNICAL_ERROR, toCapsError } from './toCapsError.js';

describe('toCapsError', () => {
  it('passes the upstream error_code through', () => {
    expect(
      toCapsError(409, {
        status_code: 409,
        error: 'conflict',
        errors: [
          {
            error_code: 'PRICE_INAPPLICABLE',
            error_description: 'This proposal price is no longer available',
          },
        ],
      }),
    ).toEqual({
      code: 'PRICE_INAPPLICABLE',
      status: 409,
      message: 'This proposal price is no longer available',
    });
  });

  it('passes through any code, even one we have never seen', () => {
    expect(toCapsError(409, { errors: [{ error_code: 'SOMETHING_NEW' }] })).toMatchObject({
      code: 'SOMETHING_NEW',
    });
  });

  it('falls back on the generic upstream error when there is no error_code', () => {
    expect(
      toCapsError(400, { error: 'validation_error', error_description: 'Invalid payload' }),
    ).toEqual({ code: 'VALIDATION_ERROR', status: 400, message: 'Invalid payload' });
  });

  it('falls back on the HTTP status without upstream body', () => {
    expect(toCapsError(404, undefined, 'Not Found')).toEqual({
      code: 'NOT_FOUND',
      status: 404,
      message: 'Not Found',
    });
  });

  it('returns a technical error for unmapped statuses', () => {
    expect(toCapsError(502, null)).toEqual({
      code: TECHNICAL_ERROR,
      status: 502,
      message: undefined,
    });
  });
});
