import { basename, dirname } from 'node:path';

export type HeaderWriter = { setHeader(name: string, value: string): unknown };

export const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';
export const NO_CACHE_CONTROL = 'no-cache';

/**
 * Vite chunks carry a content hash (`name-[hash].js`).
 */
const HASHED_FILE = /[-.][A-Za-z0-9_-]{8,}\.(?:js|mjs|css|woff2?|svg|png|jpe?g|webp)$/;

export const isHashedFile = (filePath: string) => HASHED_FILE.test(basename(filePath));

/**
 * Only the files of `assets/` can be immutable: elsewhere (Storybook's `sb-addons/…/manager-bundle.js`), a long file
 * name looks like a hash. The others (HTML, `version.json`) are revalidated, so that a browser never keeps an
 * `index.html` that references the assets of a previous release.
 */
export function getStaticsCacheControl(filePath: string): string {
  return basename(dirname(filePath)) === 'assets' && isHashedFile(filePath)
    ? IMMUTABLE_CACHE_CONTROL
    : NO_CACHE_CONTROL;
}

export function setStaticsCacheHeaders(res: HeaderWriter, filePath: string) {
  res.setHeader('Cache-Control', getStaticsCacheControl(filePath));
}
