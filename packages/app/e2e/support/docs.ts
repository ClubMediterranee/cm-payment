import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { Locator, Page } from '@playwright/test';

import { test } from '../fixtures';

/**
 * Documentation captures of the knowledge base (`pnpm test:e2e:docs`). They are taken only when `E2E_DOCS` is set, so
 * the normal runs (local and CI) neither slow down nor produce them.
 */
export const DOCS_ENABLED = !!process.env.E2E_DOCS;

/** Captures folder, read by `e2e/docs/build-kb-screens.ts`. Not versioned: the captures are regenerated. */
export const DOCS_CAPTURES_DIR = join(import.meta.dirname, '..', '..', 'e2e-docs', 'captures');

/** Tag of the scenarios taking a documentation capture: `pnpm test:e2e:docs` runs only them. */
export const DOCS_TAG = '@docs';

export type DocCapture = {
  /** Id of the KB screen document (`kb://caps/<screen>`), e.g. `screen-page-paiement`. */
  screen: string;
  /** Id of the view in the screen document, e.g. `formulaire`. */
  view: string;
  /** Zones of the view (their id in the screen document) and the element showing each one. */
  zones?: Record<string, Locator>;
};

/** The innermost `div` holding every anchor: a zone without a role or a name of its own (a card, a block). */
export const blockOf = (page: Page, ...anchors: Locator[]) =>
  anchors.reduce((block, anchor) => block.filter({ has: anchor }), page.locator('div')).last();

type Box = { x: number; y: number; width: number; height: number };

/** The page box of the first visible element, scroll included (a full-page capture starts at the top). */
const pageBox = (locator: Locator): Promise<Box | null> =>
  locator
    .first()
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: rect.x + window.scrollX,
        y: rect.y + window.scrollY,
        width: rect.width,
        height: rect.height,
      };
    })
    .catch(() => null);

const percent = (value: number, total: number) => Math.round((value / total) * 10_000) / 100;

/**
 * Takes a full-page capture of the current state for the knowledge base, with the box of each zone in percent of the
 * page, so that `build-kb-screens.ts` draws the `data-zone` hot spots of the screen document over it. Does nothing
 * outside `pnpm test:e2e:docs`. The page only holds fixture data (`e2e/data`): no real customer nor credential.
 */
export const captureForDocs = (page: Page, { screen, view, zones = {} }: DocCapture) =>
  test.step(
    `capture ${screen}#${view} for the docs`,
    async () => {
      if (!DOCS_ENABLED) return;

      // No caret nor focus ring in the capture, and no pending transition.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
      await page.mouse.move(0, 0);
      await page.waitForFunction(() => [...document.images].every((image) => image.complete));
      const size = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      }));

      const file = join(DOCS_CAPTURES_DIR, screen, `${view}.jpg`);
      await mkdir(dirname(file), { recursive: true });
      await page.screenshot({
        path: file,
        type: 'jpeg',
        quality: 60,
        fullPage: true,
        animations: 'disabled',
        caret: 'hide',
      });

      const boxes: Record<string, { left: number; top: number; width: number; height: number }> =
        {};
      for (const [zone, locator] of Object.entries(zones)) {
        const box = await pageBox(locator);
        if (!box) throw new Error(`Docs capture ${screen}#${view}: zone "${zone}" is not visible`);
        boxes[zone] = {
          left: percent(box.x, size.width),
          top: percent(box.y, size.height),
          width: percent(box.width, size.width),
          height: percent(box.height, size.height),
        };
      }

      await writeFile(
        join(DOCS_CAPTURES_DIR, screen, `${view}.json`),
        `${JSON.stringify(
          {
            screen,
            view,
            frame: `${size.width}x${size.height}`,
            url: new URL(page.url()).pathname,
            test: test.info().titlePath.join(' › '),
            zones: boxes,
          },
          null,
          2,
        )}\n`,
      );
    },
    { box: true },
  );
