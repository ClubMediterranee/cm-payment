import { existsSync } from 'node:fs';
import { basename } from 'node:path';

import {
  type HeaderWriter,
  IMMUTABLE_CACHE_CONTROL,
  isHashedFile,
  NO_CACHE_CONTROL,
} from '../statics/cacheHeaders.js';

export const MFE_MOUNT_PATH = '/mfe';

/**
 * Entry files are resolved by the Module Federation runtime on each page load: they must never be cached.
 */
const MFE_ENTRY_FILES = ['mf-manifest.json', 'mf-stats.json', 'remoteEntry.js'];

export function getMfeCacheControl(filePath: string): string {
  const file = basename(filePath);

  if (!MFE_ENTRY_FILES.includes(file) && isHashedFile(file)) {
    return IMMUTABLE_CACHE_CONTROL;
  }

  return NO_CACHE_CONTROL;
}

export function setMfeCacheHeaders(res: HeaderWriter, filePath: string) {
  res.setHeader('Cache-Control', getMfeCacheControl(filePath));
}

/**
 * The remote is mandatory in production images; elsewhere (local dev, tests) it is optional.
 */
export function checkMfeRoot(root: string | undefined, isProduction: boolean) {
  if (root && existsSync(root)) {
    return { ok: true as const };
  }

  const message = `CAPS embed remote not found at "${root}". Build it with \`pnpm --filter @clubmed/caps-mfe run build\`.`;

  if (isProduction) {
    throw new Error(message);
  }

  return { ok: false as const, message };
}
