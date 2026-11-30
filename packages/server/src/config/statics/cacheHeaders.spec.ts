import { getStaticsCacheControl, setStaticsCacheHeaders } from './cacheHeaders.js';

describe('cacheHeaders', () => {
  it.each([
    ['/app/dist/assets/index-CwM5AkO1.js', 'public, max-age=31536000, immutable'],
    ['/app/dist/assets/index-CQho9wRJ.css', 'public, max-age=31536000, immutable'],
    ['/app/dist/index.html', 'no-cache'],
    ['/app/dist/version.json', 'no-cache'],
    ['/app/dist/release.info', 'no-cache'],
    ['/app/dist/assets/short-abc.js', 'no-cache'],
    ['/assets/dist/index-CwM5AkO1.js', 'no-cache'],
    ['/storybook-static/sb-manager/runtime.js', 'no-cache'],
    ['/storybook-static/sb-addons/docs/common-manager-bundle.js', 'no-cache'],
  ])('%s => %s', (file, expected) => {
    expect(getStaticsCacheControl(file)).toBe(expected);
  });

  it('writes the Cache-Control header', () => {
    const res = { setHeader: vi.fn() };

    setStaticsCacheHeaders(res, '/app/dist/index.html');

    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-cache');
  });
});
