import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// The styles convention: a component never writes `black` / `white` with an alpha (`bg-black/45`) or `backdrop-blur-*`
// of its own. The wash is a palette step (`bg-shade-45`, `text-frost-70`), the pane is a named style (`surface-tint`)
// and the blur is its own axis (`surface-blur-md`), all from `src/index.css`. A raw wash that comes back fails here.

const presentation = fileURLToPath(new URL('../../../../src/presentation', import.meta.url));
const root = fileURLToPath(new URL('../../../..', import.meta.url));

/** The raw forms: black or white with an alpha as a colour utility or a literal rgb, and a Tailwind backdrop blur. */
const rawForms: Array<{ name: string; pattern: RegExp }> = [
  {
    name: 'black or white with an alpha (use a `shade-N` / `frost-N` step)',
    pattern:
      /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|divide|decoration|shadow)-(?:black|white)\/[\d[(]/,
  },
  { name: 'a `backdrop-blur-*` class (use `surface-blur-*`)', pattern: /\bbackdrop-blur-/ },
  {
    name: 'a literal black or white rgb with an alpha (use a `shade-N` / `frost-N` step)',
    pattern: /rgba?\(\s*(?:0[\s,_]+0[\s,_]+0|255[\s,_]+255[\s,_]+255)\s*[,/]/,
  },
  {
    name: 'a hand-written `backdrop-filter` (use `surface-blur-*`)',
    pattern: /(?:^|[\s;{])(?:-webkit-)?backdrop-filter\s*:/,
  },
];

/** The justified exceptions: a path (relative to the package) and the raw form it may keep, with the reason. */
const allowed: Array<{ file: string; form: RegExp; reason: string }> = [
  {
    file: 'src/presentation/display/kbdText/KbdText.variants.ts',
    form: /^rgba?\(/,
    reason: "A key cap's inset shadow is black at an alpha, Tailwind's own shadow recipe, not a wash over media.",
  },
  {
    file: 'src/presentation/feedback/toast/Toast.variants.ts',
    form: /^rgba?\(/,
    reason: "The glass toast's fallback drop shadow is Tailwind's `shadow-md` (black at 10%), not a wash over media.",
  },
];

function sources(dir: string): Array<string> {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(vue|ts|css)$/.test(entry.name) && !/\.test\.ts$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

describe('presentation draws no raw wash or blur', () => {
  it('finds no `bg-black/NN`, `text-white/NN`, `backdrop-blur-*`, raw rgb alpha or `backdrop-filter` in src/presentation', () => {
    const found: Array<string> = [];
    for (const file of sources(presentation)) {
      const path = relative(root, file);
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          for (const { name, pattern } of rawForms) {
            const hit = pattern.exec(line);
            if (hit && !allowed.some((entry) => entry.file === path && entry.form.test(hit[0]))) {
              found.push(`${path}:${index + 1} ${name}: ${line.trim().slice(0, 100)}`);
            }
          }
        });
    }
    expect(found).toEqual([]);
  });

  it('catches the arbitrary-value washes too', () => {
    const [wash, , rgb] = rawForms.map((form) => form.pattern);
    for (const sample of [
      'bg-black/[.4]',
      'text-white/[0.85]',
      'border-black/[40%]',
      'ring-white/(--alpha)',
      'bg-black/45',
    ]) {
      expect(wash!.test(sample), sample).toBe(true);
    }
    for (const sample of ['bg-[rgb(0_0_0/.4)]', 'bg-[rgba(255,255,255,0.2)]'])
      expect(rgb!.test(sample), sample).toBe(true);
    for (const sample of ['bg-shade-45', 'bg-black', 'text-white', 'bg-background/80']) {
      expect(wash!.test(sample), sample).toBe(false);
    }
  });

  it('keeps a reason for every exception', () => {
    for (const entry of allowed) expect(entry.reason.length).toBeGreaterThan(10);
  });
});
