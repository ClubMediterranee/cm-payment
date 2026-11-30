import { getHttpClientTimeout } from './HttpClient.js';

/**
 * Confirming a payment is a write: aborted too early, the API may have confirmed the payment while the customer gets an
 * error. 20 s stays under CloudFront's 30 s origin timeout.
 */
export const NOTIFY_TIMEOUT_MS = 20_000;

const NOTIFY_PATH = /^\/v\d+\/payments\/[^/]+\/notify$/;

/** Timeout of the routes that need more than the HTTP client default, which still wins when set higher. */
export const getRouteTimeout = (method: string, url: string): number | undefined =>
  method.toUpperCase() === 'POST' && NOTIFY_PATH.test(url)
    ? Math.max(NOTIFY_TIMEOUT_MS, getHttpClientTimeout())
    : undefined;
