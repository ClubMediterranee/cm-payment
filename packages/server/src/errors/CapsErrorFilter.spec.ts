import { BadRequest, Exception } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TECHNICAL_ERROR } from './toCapsError.js';
import { CapsErrorFilter } from './CapsErrorFilter.js';

describe('CapsErrorFilter', () => {
  beforeEach(() => PlatformTest.create());
  afterEach(() => PlatformTest.reset());

  const catchError = (error: Error) => {
    const ctx = PlatformTest.createRequestContext();
    vi.spyOn(ctx.response, 'body');

    new CapsErrorFilter().catch(error, ctx);

    return { status: ctx.response.statusCode, body: vi.mocked(ctx.response.body).mock.calls[0][0] };
  };

  it('maps an upstream exception to its error code', () => {
    const exception = new Exception(409, 'Conflict', {
      errors: [{ error_code: 'UNAVAILABLE_ACCOMMODATION', error_description: 'No more rooms' }],
    });

    expect(catchError(exception)).toEqual({
      status: 409,
      body: {
        code: 'UNAVAILABLE_ACCOMMODATION',
        status: 409,
        message: 'No more rooms',
      },
    });
  });

  it('maps a BFF exception from its status', () => {
    expect(catchError(new BadRequest('Invalid issuer type: FOO'))).toEqual({
      status: 400,
      body: { code: 'BAD_REQUEST', status: 400, message: 'Invalid issuer type: FOO' },
    });
  });

  it('hides unexpected errors behind a technical error', () => {
    expect(catchError(new Error('secret internals'))).toEqual({
      status: 500,
      body: { code: TECHNICAL_ERROR, status: 500, message: undefined },
    });
  });
});
