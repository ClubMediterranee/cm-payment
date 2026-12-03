import { Readable } from 'node:stream';

import { PlatformTest } from '@tsed/platform-http/testing';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { PaymentConfigService } from '../../services/payment_config/PaymentConfigService.js';
import { DEFAULT_HTTP_CLIENT_TIMEOUT_MS } from '../utils/index.js';
import { proxyConfig } from './index.js';

const { onResponse } = proxyConfig.options.replyOptions;

const createReply = () => {
  const reply = {
    removeHeader: vi.fn(() => reply),
    type: vi.fn(() => reply),
    send: vi.fn(() => reply),
  };
  return reply;
};

const respond = (
  statusCode: number,
  body: unknown,
  headers: Record<string, string> = {},
  reply = createReply(),
) =>
  onResponse({ headers } as unknown as FastifyRequest, reply as unknown as FastifyReply, {
    statusCode,
    headers: {},
    stream: Readable.from([JSON.stringify(body)]),
  }).then(() => reply);

describe('proxyConfig', () => {
  it('bounds the /api upstream calls with the HTTP client timeout', () => {
    expect(proxyConfig.options.replyOptions.timeout).toBe(DEFAULT_HTTP_CLIENT_TIMEOUT_MS);
  });

  it('forwards the tracing, auth and locale headers to the Club Med API', () => {
    const headers = proxyConfig.options.replyOptions.rewriteRequestHeaders(
      {
        headers: {
          'x-request-id': 'req-1',
          'x-api-key': 'key',
          authorization: 'Bearer token',
          'accept-language': 'fr-FR',
        },
      },
      { host: 'api.example' },
    );

    expect(headers).toEqual({
      host: 'api.example',
      'x-request-id': 'req-1',
      'x-api-key': 'key',
      authorization: 'Bearer token',
      'accept-language': 'fr-FR',
    });
  });

  let getErrorMessage: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await PlatformTest.create({ DIRECTUS_URL: 'http://localhost', DIRECTUS_API_TOKEN: 'token' });
    getErrorMessage = vi
      .spyOn(PlatformTest.get<PaymentConfigService>(PaymentConfigService), 'getErrorMessage')
      .mockResolvedValue('Montant incorrect');
  });

  afterEach(() => PlatformTest.reset());

  it('streams a successful response untouched', async () => {
    const reply = createReply();

    await respond(200, { ok: true }, {}, reply);

    expect(reply.send).toHaveBeenCalledWith(expect.any(Readable));
    expect(getErrorMessage).not.toHaveBeenCalled();
  });

  it('answers an upstream error with its code and its message in the request locale', async () => {
    const reply = await respond(
      400,
      { errors: [{ error_code: 'INVALID_AMOUNT', error_description: 'raw upstream text' }] },
      { 'accept-language': 'fr-FR' },
    );

    expect(getErrorMessage).toHaveBeenCalledWith('fr-FR', 'INVALID_AMOUNT');
    expect(reply.send).toHaveBeenCalledWith({
      code: 'INVALID_AMOUNT',
      message: 'Montant incorrect',
    });
  });

  it('falls back on the default locale and the status code', async () => {
    const reply = await respond(404, 'not json');

    expect(getErrorMessage).toHaveBeenCalledWith('fr-FR', 'NOT_FOUND');
    expect(reply.send).toHaveBeenCalledWith({ code: 'NOT_FOUND', message: 'Montant incorrect' });
  });
});
