import { getHttpClientTimeout } from './HttpClient.js';
import { getRouteTimeout, WRITE_TIMEOUT_MS } from './routeTimeouts.js';

vi.mock('./HttpClient.js', () => ({ getHttpClientTimeout: vi.fn() }));

describe('getRouteTimeout', () => {
  beforeEach(() => {
    vi.mocked(getHttpClientTimeout).mockReturnValue(8000);
  });

  it.each([
    ['POST', '/v3/bookings'],
    ['PATCH', '/v2/bookings/123'],
    ['POST', '/v1/payments'],
    ['POST', '/v0/payments/123/redirect_request'],
    ['POST', '/v1/payments/123/notify'],
  ])('gives the write %s %s more time than the default', (method, url) => {
    expect(getRouteTimeout(method, url)).toBe(WRITE_TIMEOUT_MS);
  });

  it('keeps a higher configured timeout', () => {
    vi.mocked(getHttpClientTimeout).mockReturnValue(25000);

    expect(getRouteTimeout('POST', '/v1/payments/123/notify')).toBe(25000);
  });

  it.each([
    ['GET', '/v1/payments/123/notify'],
    ['GET', '/v2/bookings/123'],
    ['GET', '/v0/payments/123/status'],
    ['POST', '/v0/payment_providers/123/request_token'],
    ['POST', '/v1/payments/123/notify/other'],
  ])('leaves %s %s on the default timeout', (method, url) => {
    expect(getRouteTimeout(method, url)).toBeUndefined();
  });
});
