/**
 * Builds the screen documents of the knowledge base (project `caps`) from the E2E documentation captures.
 *
 *   pnpm --filter @clubmed/app test:e2e:docs      # takes the captures (e2e-docs/captures)
 *   pnpm --filter @clubmed/app docs:kb-screens    # writes e2e-docs/kb/<screen>.md
 *   pnpm --filter @clubmed/app docs:kb-screens --upload <link> [--proposal <iid>] [--dry-run]
 *   pnpm --filter @clubmed/app docs:kb-screens --screens <screen>,<screen> …   # only these screens (unchanged ones stay)
 *
 * Each screen document (`e2e/docs/screens/<screen>.md`, or the published version downloaded into `--base <dir>` so
 * that the reviewers' changes are kept) gets, in place of its previous drawing, one `html view=<view>` block per
 * capture: the JPEG inlined in base64 and a `data-zone` hot spot over each zone the scenario located. The upload link
 * comes from the knowledge MCP tool `kb_publish_screens`; one document is sent per request.
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

type Capture = {
  screen: string;
  view: string;
  frame: string;
  zones: Record<string, { left: number; top: number; width: number; height: number }>;
};

const appDir = join(import.meta.dirname, '..', '..');
const capturesDir = join(appDir, 'e2e-docs', 'captures');
const outDir = join(appDir, 'e2e-docs', 'kb');
/**
 * The KB renders a document only up to 1 MB (the upload takes 3.8 MB, but the screen page then fails to open): above,
 * split the views into another screen document.
 */
const MAX_BYTES = 950_000;

const { values: args } = parseArgs({
  options: {
    base: { type: 'string', default: join(import.meta.dirname, 'screens') },
    upload: { type: 'string' },
    proposal: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
    screens: { type: 'string' },
  },
});

const CSS = [
  '```css screen',
  '.cap{position:relative;max-width:1280px}',
  '.cap>img{display:block;width:100%;height:auto}',
  '.cap>.hot{position:absolute;background:transparent}',
  '```',
].join('\n');

/** Drops the drawing of a previous build: the `css screen` and `html view=…` blocks. */
const withoutDrawing = (markdown: string) =>
  markdown.replace(/\n*```(?:css screen|html view=[\w-]+)\n[\s\S]*?\n```/g, '').trimEnd();

const drawing = async (capture: Capture) => {
  const image = await readFile(join(capturesDir, capture.screen, `${capture.view}.jpg`));
  const spots = Object.entries(capture.zones).map(
    ([zone, box]) =>
      `<span class="hot" data-zone="${zone}" style="left:${box.left}%;top:${box.top}%;width:${box.width}%;height:${box.height}%"></span>`,
  );
  return [
    `\`\`\`html view=${capture.view}`,
    `<div class="cap"><img src="data:image/jpeg;base64,${image.toString('base64')}" alt="">`,
    ...spots,
    '</div>',
    '```',
  ].join('\n');
};

const readCaptures = async (screen: string): Promise<Capture[]> => {
  const files = (await readdir(join(capturesDir, screen))).filter((file) => file.endsWith('.json'));
  return Promise.all(
    files
      .sort()
      .map(async (file) => JSON.parse(await readFile(join(capturesDir, screen, file), 'utf8'))),
  );
};

const upload = async (markdown: string, proposal: string | undefined) => {
  const response = await fetch(args.upload!, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      markdown,
      ...(proposal ? { proposal: Number(proposal) } : {}),
      dry_run: args['dry-run'],
    }),
  });
  const answer = (await response.json()) as Record<string, unknown>;
  if (!response.ok || answer.error) throw new Error(JSON.stringify(answer, null, 2));
  return answer;
};

if (!existsSync(capturesDir)) {
  throw new Error('No capture: run `pnpm --filter @clubmed/app test:e2e:docs` first.');
}
await mkdir(outDir, { recursive: true });

const only = args.screens?.split(',');
const screens = (await readdir(capturesDir))
  .filter((screen) => !only || only.includes(screen))
  .sort();
const built: { screen: string; markdown: string }[] = [];
for (const screen of screens) {
  const source = join(args.base, `${screen}.md`);
  if (!existsSync(source)) {
    throw new Error(`Captures of "${screen}" without a screen document: add ${source}.`);
  }
  const document = await readFile(source, 'utf8');
  const captures = await readCaptures(screen);
  for (const capture of captures) {
    if (!new RegExp(`^\\s+- id: ${capture.view}$`, 'm').test(document)) {
      throw new Error(`${screen}: the view "${capture.view}" is captured but not described.`);
    }
    for (const zone of Object.keys(capture.zones)) {
      if (!new RegExp(`^\\s+- id: ${zone}$`, 'm').test(document)) {
        throw new Error(`${screen}#${capture.view}: the zone "${zone}" is not described.`);
      }
    }
  }

  const markdown = `${[withoutDrawing(document), CSS, ...(await Promise.all(captures.map(drawing)))].join('\n\n')}\n`;
  const bytes = Buffer.byteLength(markdown);
  if (bytes > MAX_BYTES) {
    throw new Error(
      `${screen}: ${bytes} bytes, above the KB rendering limit (1 MB): move views to another screen document.`,
    );
  }
  const target = join(outDir, `${screen}.md`);
  await writeFile(target, markdown);
  console.log(`${screen}: ${captures.length} view(s), ${Math.round(bytes / 1024)} KB → ${target}`);

  built.push({ screen, markdown });
}

/**
 * The server refuses a reference to a document that is neither published nor in the proposal. Screens of this batch
 * that cite each other are sent twice: first without the lines citing another screen of the batch, then whole.
 */
const target = `kb://[a-z0-9-]+/(?:${screens.join('|')})\\b`;
/** A flow mapping item (a transition, possibly wrapped over several lines by oxfmt), then any other line. */
const crossReference = new RegExp(`^ *- \\{[^}]*${target}[^}]*\\}\n|^.*${target}.*\n`, 'gm');
/** A top-level list left empty (every transition or related document cited the batch) is dropped. */
const emptyList = /^[a-z][\w-]*:\n(?=[a-z-][\w-]*:|---)/gm;
const withoutCrossReferences = (markdown: string) =>
  markdown.replace(crossReference, '').replace(emptyList, '');

if (args.upload) {
  let proposal = args.proposal;
  const send = async (label: string, screen: string, markdown: string) => {
    const answer = await upload(markdown, proposal);
    proposal ??= String(answer.proposal);
    console.log(`${screen} (${label}): ${JSON.stringify(answer)}`);
  };
  const crossed = built.filter(({ markdown }) => withoutCrossReferences(markdown) !== markdown);
  if (crossed.length && !args['dry-run']) {
    for (const { screen, markdown } of crossed) {
      await send('without cross references', screen, withoutCrossReferences(markdown));
    }
  }
  for (const { screen, markdown } of built) {
    // A dry run cannot see the screens it has not sent: check them without their cross references.
    await send(
      args['dry-run'] ? 'dry run' : 'whole',
      screen,
      args['dry-run'] ? withoutCrossReferences(markdown) : markdown,
    );
  }
}
