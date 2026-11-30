import { describe, expect, it } from 'vitest';

import { TECHNICAL_ERROR, toCapsCode } from './toCapsCode.js';

describe('toCapsCode', () => {
  it('passes the upstream error_code through', () => {
    expect(
      toCapsCode(409, {
        status_code: 409,
        error: 'conflict',
        errors: [{ error_code: 'PRICE_INAPPLICABLE' }],
      }),
    ).toBe('PRICE_INAPPLICABLE');
  });

  it('passes through any code, even one we have never seen', () => {
    expect(toCapsCode(409, { errors: [{ error_code: 'SOMETHING_NEW' }] })).toBe('SOMETHING_NEW');
  });

  it('falls back on the generic upstream error when there is no error_code', () => {
    expect(toCapsCode(400, { error: 'validation_error' })).toBe('VALIDATION_ERROR');
  });

  it('falls back on the HTTP status without upstream body', () => {
    expect(toCapsCode(404, undefined)).toBe('NOT_FOUND');
  });

  it('returns a technical error for unmapped statuses', () => {
    expect(toCapsCode(502, null)).toBe(TECHNICAL_ERROR);
  });
});
