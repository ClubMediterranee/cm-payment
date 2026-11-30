import '../utils/index.js';

import type { IncomingHttpHeaders } from 'node:http';
import type { Readable } from 'node:stream';
import { text } from 'node:stream/consumers';
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib';

import httpProxy from '@fastify/http-proxy';
import { inject } from '@tsed/di';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { toCapsCode } from '../../errors/toCapsCode.js';
import { DEFAULT_LOCALE } from '../../services/payment_config/constants.js';
import { PaymentConfigService } from '../../services/payment_config/PaymentConfigService.js';

import { HTTP_CLIENT_TIMEOUT_MS } from '../utils/index.js';

const CLUBMED_API_URL = process.env.CLUBMED_API_URL || 'https://api.integ.clubmed.com';

type UpstreamResponse = {
  statusCode: number;
  headers: IncomingHttpHeaders;
  stream: Readable;
};

const DECOMPRESSORS: Record<string, () => NodeJS.ReadWriteStream> = {
  gzip: createGunzip,
  deflate: createInflate,
  br: createBrotliDecompress,
};

const readJson = async ({ headers, stream }: UpstreamResponse) => {
  const decompress = DECOMPRESSORS[String(headers['content-encoding'])];

  try {
    return JSON.parse(await text(decompress ? stream.pipe(decompress()) : stream));
  } catch {
    return undefined;
  }
};

export const proxyConfig = {
  use: httpProxy,
  options: {
    upstream: CLUBMED_API_URL,
    prefix: '/api',
    rewritePrefix: '/',
    http2: false,
    replyOptions: {
      // Same timeout as the HTTP client: undici waits 300 s by default, far past CloudFront's 30 s. Answers 504.
      timeout: HTTP_CLIENT_TIMEOUT_MS,
      rewriteRequestHeaders: (originalReq: any, headers: any) => ({
        ...headers,
        ...(originalReq.headers['x-request-id'] && {
          'x-request-id': originalReq.headers['x-request-id'],
        }),
        ...(originalReq.headers['x-api-key'] && {
          'x-api-key': originalReq.headers['x-api-key'],
        }),
        ...(originalReq.headers.authorization && {
          authorization: originalReq.headers.authorization,
        }),
        ...(originalReq.headers['accept-language'] && {
          'accept-language': originalReq.headers['accept-language'],
        }),
      }),
      onResponse: async (
        request: FastifyRequest,
        reply: FastifyReply,
        response: UpstreamResponse,
      ) => {
        if (response.statusCode < 400) {
          return reply.send(response.stream);
        }

        const code = toCapsCode(response.statusCode, await readJson(response));
        const locale = request.headers['accept-language'] || DEFAULT_LOCALE;
        const message = await inject(PaymentConfigService).getErrorMessage(locale, code);

        return reply
          .removeHeader('content-length')
          .removeHeader('content-encoding')
          .type('application/json')
          .send({ code, message });
      },
    },
  },
};
