import { getHttpClientTimeout } from './HttpClient.js';
import { getRouteTimeout, NOTIFY_TIMEOUT_MS } from './routeTimeouts.js';

vi.mock('./HttpClient.js', () => ({ getHttpClientTimeout: vi.fn() }));

describe('getRouteTimeout', () => {
  beforeEach(() => {
    vi.mocked(getHttpClientTimeout).mockReturnValue(8000);
  });

  it('gives the payment notify more time than the default', () => {
    expect(getRouteTimeout('POST', '/v1/payments/123/notify')).toBe(NOTIFY_TIMEOUT_MS);
  });

  it('keeps a higher configured timeout', () => {
    vi.mocked(getHttpClientTimeout).mockReturnValue(25000);

    expect(getRouteTimeout('POST', '/v1/payments/123/notify')).toBe(25000);
  });

  it.each([
    ['GET', '/v1/payments/123/notify'],
    ['POST', '/v1/payments'],
    ['GET', '/v0/payments/123/status'],
    ['POST', '/v0/payments/123/redirect-request'],
    ['POST', '/v1/payments/123/notify/other'],
  ])('leaves %s %s on the default timeout', (method, url) => {
    expect(getRouteTimeout(method, url)).toBeUndefined();
  });
});
