import { BadRequest, Exception } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PaymentConfigService } from '../services/payment_config/PaymentConfigService.js';
import { CapsErrorFilter } from './CapsErrorFilter.js';
import { TECHNICAL_ERROR } from './toCapsCode.js';

describe('CapsErrorFilter', () => {
  const getErrorMessage = vi.fn(async (locale: string, code: string) => `${code} in ${locale}`);

  beforeEach(() => PlatformTest.create());
  afterEach(() => {
    getErrorMessage.mockClear();
    return PlatformTest.reset();
  });

  const catchError = async (error: Error, acceptLanguage?: string) => {
    const filter = await PlatformTest.invoke<CapsErrorFilter>(CapsErrorFilter, [
      { token: PaymentConfigService, use: { getErrorMessage } },
    ]);
    const ctx = PlatformTest.createRequestContext({
      event: { request: { headers: { 'accept-language': acceptLanguage } } },
    });
    vi.spyOn(ctx.response, 'body');

    await filter.catch(error, ctx);

    return { status: ctx.response.statusCode, body: vi.mocked(ctx.response.body).mock.calls[0][0] };
  };

  it('answers with the upstream error code and its translated message', async () => {
    const exception = new Exception(409, 'Conflict', {
      errors: [{ error_code: 'UNAVAILABLE_ACCOMMODATION' }],
    });

    expect(await catchError(exception, 'fr-FR')).toEqual({
      status: 409,
      body: { code: 'UNAVAILABLE_ACCOMMODATION', message: 'UNAVAILABLE_ACCOMMODATION in fr-FR' },
    });
  });

  it('maps a BFF exception from its status and falls back on the default locale', async () => {
    expect(await catchError(new BadRequest('Invalid issuer type: FOO'))).toEqual({
      status: 400,
      body: { code: 'BAD_REQUEST', message: 'BAD_REQUEST in fr-FR' },
    });
  });

  it('hides unexpected errors behind a technical error', async () => {
    expect(await catchError(new Error('secret internals'), 'en-US')).toEqual({
      status: 500,
      body: { code: TECHNICAL_ERROR, message: 'TECHNICAL_ERROR in en-US' },
    });
  });
});
