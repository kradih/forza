import { writeFileSync } from 'node:fs';
import { catalog } from '../src/catalog.ts';
import { en } from '../src/i18n/en.ts';
import { es } from '../src/i18n/es.ts';

const rows = catalog.map(({ id, name, group, weights, perSide }) =>
  JSON.stringify({ id, name, group: { en: en[group], es: es[group] }, weights, perSide }),
);
writeFileSync(
  new URL('../ios/App/Watch/Exercises.json', import.meta.url),
  '[\n  ' + rows.join(',\n  ') + '\n]\n',
);
