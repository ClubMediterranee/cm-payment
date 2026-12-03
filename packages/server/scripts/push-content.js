import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createDirectus,
  createItem,
  readItems,
  rest,
  staticToken,
  updateItem,
} from '@directus/sdk';

const apply = process.argv.includes('--apply');
const { DIRECTUS_URL, DIRECTUS_API_TOKEN } = process.env;

if (!DIRECTUS_URL || !DIRECTUS_API_TOKEN) {
  throw new Error('DIRECTUS_URL and DIRECTUS_API_TOKEN are required');
}

const content = join(dirname(fileURLToPath(import.meta.url)), '..', 'resources', 'content');
const read = (name) => JSON.parse(readFileSync(join(content, name), 'utf8'));

const localesByLanguage = read('locales.json');
const texts = Object.fromEntries(
  Object.keys(localesByLanguage).map((language) => [language, read(`${language}.json`)]),
);

const rows = Object.keys(texts.en).map((key) => ({
  status: 'published',
  key,
  type: 'string',
  translations: Object.entries(localesByLanguage).flatMap(([language, locales]) =>
    locales.map((languages_code) => ({ languages_code, value: texts[language][key] })),
  ),
}));

const client = createDirectus(DIRECTUS_URL).with(staticToken(DIRECTUS_API_TOKEN)).with(rest());

const languages = await client.request(readItems('languages', { fields: ['code'], limit: -1 }));
const items = await client.request(
  readItems('caps_content', {
    fields: ['id', 'key', { translations: ['languages_code'] }],
    limit: -1,
  }),
);

const knownLanguages = new Set(languages.map(({ code }) => code));
const itemsByKey = new Map(items.map((item) => [item.key, item]));
const skipped = new Set();
let created = 0;
let added = 0;

for (const row of rows) {
  const item = itemsByKey.get(row.key);
  const existing = new Set(item?.translations.map(({ languages_code }) => languages_code));

  const missing = row.translations.filter(({ languages_code }) => {
    if (!knownLanguages.has(languages_code)) skipped.add(languages_code);
    return knownLanguages.has(languages_code) && !existing.has(languages_code);
  });

  if (!missing.length) continue;

  created += item ? 0 : 1;
  added += missing.length;

  if (apply) {
    await client.request(
      item
        ? updateItem('caps_content', item.id, {
            translations: { create: missing, update: [], delete: [] },
          })
        : createItem('caps_content', { ...row, translations: missing }),
    );
  }
}

console.log(`${apply ? 'Done' : 'Dry run, add --apply to write'} on ${DIRECTUS_URL}`);
console.log(`${created} items created, ${added} translations added`);
if (skipped.size) console.log(`Skipped, not in languages: ${[...skipped].join(', ')}`);
