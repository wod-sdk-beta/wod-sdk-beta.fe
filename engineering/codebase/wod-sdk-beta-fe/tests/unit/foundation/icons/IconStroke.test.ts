import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';
import { beforeAll, describe, expect, it } from 'vitest';

// Icons draw one stroke, `--icon-stroke`: the token is in the stylesheet, the rule that draws it reaches every lucide
// svg and every `data-icon` glyph, and no source file sets a width of its own on an icon.

const srcRoot = fileURLToPath(new URL('../../../../src', import.meta.url));
const sdkCss = join(srcRoot, 'index.css');
const tailwindCss = createRequire(import.meta.url).resolve('tailwindcss/index.css');

let css: string;

beforeAll(async () => {
  const compiler = await compile(`@import '${sdkCss}';`, {
    base: dirname(sdkCss),
    async loadStylesheet(id, base) {
      const path = id === 'tailwindcss' ? tailwindCss : resolve(base, id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  css = compiler.build([]);
});

describe('--icon-stroke', () => {
  it('defaults to 1.5px', () => {
    expect(css).toMatch(/--icon-stroke:\s*1\.5px;/);
  });

  it('is the stroke width of every lucide svg and data-icon glyph', () => {
    expect(css).toMatch(/svg\.lucide,\s*svg\[data-icon\]\s*\{\s*stroke-width:\s*var\(--icon-stroke\);\s*\}/);
  });

  it('draws that width in screen pixels, so the viewBox scale does not thin a small icon', () => {
    expect(css).toMatch(/svg\.lucide \*,\s*svg\[data-icon\] \*\s*\{\s*vector-effect:\s*non-scaling-stroke;\s*\}/);
  });

  it('is the width the markup carries before the stylesheet loads', () => {
    const icon = readFileSync(join(srcRoot, 'foundation/icons/icon/Icon.vue'), 'utf8');
    const token = /--icon-stroke:\s*([\d.]+)px;/.exec(css)![1];
    expect(icon).toContain(`const IconStrokeFallback = ${token};`);
  });
});

/** A file that sets a stroke width: `stroke-width`, `strokeWidth`, or a numeric `stroke-<n>` / `stroke-[<n>]` class. */
const strokeWidth = /stroke-?width|(?<![\w-])stroke-(?:\d|\[[^\]]*\d)/i;

/** The one file that binds the icon stroke: `Icon` hands every adapter the fallback width. */
const iconOwner = 'foundation/icons/icon/Icon.vue';

/**
 * The files that set a stroke width and are not icons. Each draws a chart, a control or an ink line whose width is its
 * own data (a prop, a zoom, a severity); an icon takes `--icon-stroke` and never lists here.
 */
const notIcons: Readonly<Record<string, string>> = {
  'presentation/display/ganttTimeline/GanttTimeline.vue': 'chart lines: dependency connectors, milestones, today line',
  'presentation/display/sparkline/Sparkline.vue': 'chart lines: the series and its baseline',
  'presentation/feedback/liveCursorIndicator/LiveCursorIndicator.vue': 'the white halo of a filled cursor shape',
  'presentation/feedback/progressCircleIndicator/ProgressCircleIndicator.vue':
    'progress arc, width is the thickness prop',
  'presentation/feedback/toastHost/ToastRing.vue': 'countdown ring around the close button',
  'presentation/forms/knobInput/KnobInput.vue': 'dial track, value arc and pointer',
  'presentation/forms/nodeEditor/NodeEditor.vue': 'graph edges, width follows the zoom',
  'presentation/forms/signatureInput/SignatureExtensions.ts': "the reader's ink, width is the penWidth prop",
};

/** Every `.vue` and `.ts` under `src/`, as a path relative to it. */
function sourceFiles(): Array<string> {
  return readdirSync(srcRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(vue|ts)$/.test(entry.name))
    .map((entry) => relative(srcRoot, join(entry.parentPath, entry.name)).split('\\').join('/'));
}

describe('stroke widths in src', () => {
  const setters = sourceFiles().filter((file) => strokeWidth.test(readFileSync(join(srcRoot, file), 'utf8')));

  it('are set by no icon outside the allowlisted non-icon files', () => {
    expect(setters.filter((file) => file !== iconOwner && !(file in notIcons))).toEqual([]);
  });

  it('are allowlisted only for files that still set one', () => {
    expect(Object.keys(notIcons).filter((file) => !setters.includes(file))).toEqual([]);
  });

  it('are bound for icons by Icon alone', () => {
    const binders = sourceFiles().filter((file) =>
      /absolute-?stroke-?width/i.test(readFileSync(join(srcRoot, file), 'utf8')),
    );
    expect(binders).toEqual([iconOwner]);
  });
});
