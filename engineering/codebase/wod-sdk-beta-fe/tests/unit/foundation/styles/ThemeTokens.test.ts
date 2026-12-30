import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { Layer, PopMotion } from '@src/foundation/styles';

const Theme = readFileSync(fileURLToPath(new URL('../../../../src/index.css', import.meta.url)), 'utf8');

it('keeps the Layer tiers and the z-index tokens equal', () => {
  const tokens = [...Theme.matchAll(/--z-index-([a-z]+): (-?\d+);/g)].map(([, name, value]) => [name, Number(value)]);
  expect(tokens).toEqual(Object.entries(Layer).map(([name, value]) => [name.toLowerCase(), value]));
});

it('names only animations the theme defines in PopMotion', () => {
  const names = Object.values(PopMotion).flatMap((classes) => classes.match(/--animate-[a-z-]+/g) ?? []);
  expect(names).toHaveLength(4);
  for (const name of names) expect(Theme).toContain(`${name}: `);
});
