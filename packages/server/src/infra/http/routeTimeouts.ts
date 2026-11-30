import { getHttpClientTimeout } from './HttpClient.js';

/**
 * A write aborted too early may have succeeded on the API while the customer or the seller gets an error. 20 s stays
 * under CloudFront's 30 s origin timeout, for one call.
 */
export const WRITE_TIMEOUT_MS = 20_000;

const WRITE_ROUTES: [method: string, path: RegExp][] = [
  ['POST', /^\/v\d+\/bookings$/],
  ['PATCH', /^\/v\d+\/bookings\/[^/]+$/],
  ['POST', /^\/v\d+\/payments$/],
  ['POST', /^\/v\d+\/payments\/[^/]+\/redirect_request$/],
  ['POST', /^\/v\d+\/payments\/[^/]+\/notify$/],
];

/** Timeout of the routes that need more than the HTTP client default, which still wins when set higher. */
export const getRouteTimeout = (method: string, url: string): number | undefined =>
  WRITE_ROUTES.some(([verb, path]) => verb === method.toUpperCase() && path.test(url))
    ? Math.max(WRITE_TIMEOUT_MS, getHttpClientTimeout())
    : undefined;
