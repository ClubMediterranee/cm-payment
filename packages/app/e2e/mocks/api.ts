import { expect, type Page, type Request, type Route } from '@playwright/test';

/** A mocked response: a JSON body (status 200), or a full reply, or a network failure. */
export type MockReply<T = unknown> =
  | { json: T; status?: number; delay?: number }
  | { status: number; json?: unknown; body?: string; delay?: number }
  | { abort: 'timedout' | 'failed' | 'connectionrefused'; delay?: number };

export type MockHandler<T = unknown> =
  | MockReply<T>
  | ((request: Request, match: RegExpMatchArray) => MockReply<T> | Promise<MockReply<T>>);

export type ApiRoute = {
  method?: string;
  /** Matched against the URL pathname. */
  path: RegExp;
  handler: MockHandler;
};

export type RecordedCall = {
  method: string;
  url: URL;
  headers: Record<string, string>;
  body: unknown;
};

export const reply = <T>(json: T, status = 200): MockReply<T> => ({ json, status });

const isApiCall = (url: URL) =>
  url.hostname === 'localhost' &&
  (url.pathname.startsWith('/rest/') || url.pathname.startsWith('/api/'));

const parseBody = (request: Request) => {
  const raw = request.postData();
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

/**
 * Answers the calls of the app and of the SDK to the CAPS server (`/rest/*`) and to the Club Med API proxied under
 * `/api/*`. Routes are matched in order, the first one wins: put overrides first. A call no route matches gets a 501 and
 * is listed in `unmocked`, which the test fixture asserts empty.
 */
export class ApiMock {
  readonly calls: RecordedCall[] = [];
  readonly unmocked: string[] = [];
  private routes: ApiRoute[] = [];
  private disposed = false;
  private release!: () => void;
  /** Resolved by `dispose()`: a delayed reply stops waiting when the test ends. */
  private readonly teardown = new Promise<void>((resolve) => (this.release = resolve));

  constructor(routes: ApiRoute[]) {
    this.routes = routes;
  }

  /** Ends the pending delayed replies (called by the fixture teardown). */
  dispose() {
    this.disposed = true;
    this.release();
  }

  /**
   * The first recorded call to `path`, waiting for it: the app may call an endpoint after the element a test waited
   * for, so a recorded call is never read without this (web-first) wait.
   */
  async firstCall(path: RegExp | string, method = 'GET') {
    await expect
      .poll(() => this.callsTo(path, method).length, {
        message: `${method} ${path} was not called`,
      })
      .toBeGreaterThan(0);
    return this.callsTo(path, method)[0];
  }

  /** Adds routes that take precedence over the ones already registered. */
  use(...routes: ApiRoute[]) {
    this.routes = [...routes, ...this.routes];
    return this;
  }

  /** Recorded calls whose pathname matches `path` (and `method` when given). */
  callsTo(path: RegExp | string, method?: string) {
    return this.calls.filter(
      (call) =>
        (typeof path === 'string' ? call.url.pathname === path : path.test(call.url.pathname)) &&
        (!method || call.method === method),
    );
  }

  async install(page: Page) {
    await page.route(isApiCall, (route) => this.handle(route));
  }

  private async handle(route: Route) {
    const request = route.request();
    const url = new URL(request.url());
    this.calls.push({
      method: request.method(),
      url,
      headers: request.headers(),
      body: parseBody(request),
    });

    for (const { method = 'GET', path, handler } of this.routes) {
      const match = url.pathname.match(path);
      if (request.method() !== method || !match) continue;

      const result = typeof handler === 'function' ? await handler(request, match) : handler;
      if (result.delay) {
        await Promise.race([
          new Promise((resolve) => setTimeout(resolve, result.delay)),
          this.teardown,
        ]);
        if (this.disposed) return;
      }
      if ('abort' in result) return route.abort(result.abort);

      return route.fulfill({
        status: result.status ?? 200,
        contentType: 'application/json',
        body:
          'body' in result && result.body !== undefined
            ? result.body
            : JSON.stringify(result.json ?? {}),
      });
    }

    this.unmocked.push(`${request.method()} ${url.pathname}${url.search}`);
    return route.fulfill({ status: 501, json: { message: `E2E: ${url.pathname} is not mocked` } });
  }
}
