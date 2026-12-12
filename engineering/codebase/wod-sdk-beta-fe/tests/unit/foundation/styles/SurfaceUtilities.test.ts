import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';
import { beforeAll, describe, expect, it } from 'vitest';

// Every `surface-*` helper is an `@utility`: Tailwind v4 drops a variant on a plain class silently, so SCFD's
// `phone:surface-ambient` compiled to nothing and left the sticky tab row a flat band (2026-11-30).

const sdkCss = fileURLToPath(new URL('../../../../src/index.css', import.meta.url));
const tailwindCss = createRequire(import.meta.url).resolve('tailwindcss/index.css');
const source = readFileSync(sdkCss, 'utf8');

const helpers = [
  'surface-sheen',
  'surface-glow',
  'surface-bevel',
  'surface-ambient',
  'surface-tint',
  'surface-success',
  'surface-frost',
  'surface-glass',
  'surface-glass-side',
  'surface-glass-menu',
  'surface-blur',
];

let css: string;

beforeAll(async () => {
  const compiler = await compile(`@import '${sdkCss}';`, {
    base: dirname(sdkCss),
    async loadStylesheet(id, base) {
      const path = id === 'tailwindcss' ? tailwindCss : resolve(base, id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  css = compiler.build(helpers.flatMap((helper) => [`phone:${helper}`, `hover:${helper}`]));
});

describe('surface helpers', () => {
  it('defines no surface-* helper as a plain class', () => {
    expect(source.match(/^\s*\.surface-[\w-]+[^{]*\{/gm) ?? []).toEqual([]);
  });

  it.each(helpers)('%s is an @utility', (helper) => {
    expect(source).toMatch(new RegExp(`^@utility ${helper} \\{`, 'm'));
  });

  it.each(helpers)('phone:%s and hover:%s compile to a rule', (helper) => {
    expect(css).toContain(`.phone\\:${helper}`);
    expect(css).toContain(`.hover\\:${helper}`);
  });

  it('defines the sized blur as a functional @utility on the --blur-* scale', () => {
    expect(source).toMatch(/^@utility surface-blur-\* \{/m);
  });
});
