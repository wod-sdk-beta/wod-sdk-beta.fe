import { describe, expect, it } from 'vitest';
import * as themesBarrel from '@src/foundation/themes';
import {
  candidateThemes,
  contrastPairRatio,
  contrastPairs,
  contrastRatio,
  emitThemesManifest,
  generateTheme,
  getTheme,
  Oklch,
  oklchToHex,
  parseColor,
  readableForeground,
  SemanticTokens,
  SurfaceFinish,
  ThemeCatalog,
  ThemeIds,
  THEMES,
  themeToCss,
  ThemeStatus,
  validatedThemes,
  validateTheme,
} from '@src/foundation/themes';

/*
 * Smoke depth, `unit` project (node). The engine is pure math over an OKLCH seed, so the two
 * things worth pinning are the ones a curated-theme drift would break silently:
 * the generator emits the FULL documented token set for both modes, and the color conversion
 * round-trips — a hue that drifts on the way out and back is a brand color the app renders
 * slightly wrong on every surface.
 */

describe('generateTheme', () => {
  const theme = generateTheme({ id: 'smoke-seed', name: 'Smoke Seed', primaryHue: 265 });

  it('emits every semantic token in both modes', () => {
    for (const token of SemanticTokens) {
      expect(theme.light[token], `light is missing \`${token}\``).toBeDefined();
      expect(theme.dark[token], `dark is missing \`${token}\``).toBeDefined();
    }
  });

  it('is deterministic — the same seed yields an identical theme', () => {
    const again = generateTheme({ id: 'smoke-seed', name: 'Smoke Seed', primaryHue: 265 });
    expect(again).toEqual(theme);
  });

  it('lands a generated theme at `candidate`, never `validated`', () => {
    expect(theme.status).toBe(ThemeStatus.Candidate);
  });

  it('carries a contrast verdict, and the validator agrees with it', () => {
    expect(validateTheme({ light: theme.light, dark: theme.dark }).contrastAA).toBe(theme.meta.contrastAA);
  });

  it('scores each public pair with the ratio the validator gates on', () => {
    const failing = (['light', 'dark'] as const).flatMap((mode) =>
      contrastPairs().filter((pair) => !(contrastPairRatio(theme[mode], pair) >= pair.min)),
    );
    expect(failing.length === 0).toBe(theme.meta.contrastAA);
    const translucent = contrastPairs().find((pair) => pair.bg === 'primary' && pair.opacity !== undefined)!;
    // A translucent fill composites over its host surface, so it never scores like the opaque token.
    expect(contrastPairRatio(theme.light, translucent)).not.toBe(
      contrastRatio(parseColor(theme.light[translucent.fg])!, parseColor(theme.light[translucent.bg])!),
    );
  });
});

describe('Oklch conversion', () => {
  it('round-trips a color through hex without drifting', () => {
    const source = { l: 0.62, c: 0.16, h: 265 };
    const back = parseColor(oklchToHex(source));

    expect(back).not.toBeNull();
    expect(back?.l).toBeCloseTo(source.l, 2);
    expect(back?.c).toBeCloseTo(source.c, 2);
    expect(back?.h).toBeCloseTo(source.h, 0);
  });

  it('normalizes a hue onto 0–360', () => {
    expect(Oklch.normalizeHue(400)).toBeCloseTo(40, 6);
    expect(Oklch.normalizeHue(-40)).toBeCloseTo(320, 6);
  });

  it('returns null for a value it cannot read, rather than a bogus color', () => {
    expect(parseColor('not a color')).toBeNull();
  });

  it('reports the maximum ratio for black against white', () => {
    expect(contrastRatio({ l: 0, c: 0, h: 0 }, { l: 1, c: 0, h: 0 })).toBeCloseTo(21, 0);
  });
});

describe('the curated registry', () => {
  it('resolves a shipped theme by id', () => {
    const first = THEMES[0];
    expect(first).toBeDefined();
    expect(getTheme(first?.id ?? '')).toBe(first);
  });
});

it('rejects malformed OKLCH numeric fields instead of accepting parseFloat prefixes', () => {
  expect(parseColor('oklch(50..2% 0.1 30)')).toBeNull();
  expect(parseColor('oklch(. 0.1 30)')).toBeNull();
  expect(parseColor('oklch(50% 0.1 -30)')?.h).toBe(330);
});
it('resolves catalog entries consistently through lookup and array access', () => {
  const theme = getTheme('wod');
  expect(theme).toBeDefined();
  expect(THEMES.find((entry) => entry.id === 'wod')).toBe(theme);
  expect(getTheme('wod')).toBe(theme);
  expect(getTheme('missing-theme')).toBeUndefined();
});

it('ships the Wheelhouse directions with their glass backdrops, AA in both modes', () => {
  const ids = ['glass-harbor', 'frost', 'bento-deck', 'harbor-frost'];
  for (const id of ids) {
    const theme = getTheme(id);
    expect(theme, id).toBeDefined();
    expect(theme!.meta.contrastAA, `${id}: ${theme!.meta.failures?.join('; ')}`).toBe(true);
  }
  const css = themeToCss(getTheme('harbor-frost')!);
  const [light, dark] = css.split('\n\n');
  expect(light).toContain('--theme-ambient: radial-gradient(');
  expect(dark).toContain('--theme-ambient: radial-gradient(');
  expect(light).not.toEqual(dark);
  expect(themeToCss(getTheme('bento-deck')!)).not.toContain('--theme-ambient');
});

describe('the platform theme', () => {
  const theme = getTheme('platform')!;

  it('is the validated shared theme, listed first', () => {
    expect(theme).toBeDefined();
    expect(theme.name).toBe('Platform');
    expect(theme.status).toBe(ThemeStatus.Validated);
    expect(ThemeIds[0]).toBe('platform');
    expect(ThemeCatalog[0]).toEqual({ id: 'platform', name: 'Platform', status: ThemeStatus.Validated });
    expect(validatedThemes()).toContain(theme);
    expect(candidateThemes()).not.toContain(theme);
  });

  it('defines every token of the contract in both modes and clears AA', () => {
    for (const token of SemanticTokens) {
      expect(theme.light[token], `light \`${token}\``).toMatch(/^#[0-9a-f]{6}$/u);
      expect(theme.dark[token], `dark \`${token}\``).toMatch(/^#[0-9a-f]{6}$/u);
    }
    expect(theme.meta, theme.meta.failures?.join('; ')).toEqual({ contrastAA: true });
    expect(validateTheme(theme)).toEqual({ contrastAA: true });
  });

  it('keeps the palette surfaces, fills and fields unchanged', () => {
    expect(theme.light).toMatchObject({
      background: '#f4f4ef',
      card: '#ffffff',
      field: '#ffffff',
      muted: '#eaece5',
      border: '#dde2d8',
      input: '#758579',
      primary: '#285c4b',
      accent: '#806235',
    });
    expect(theme.dark).toMatchObject({
      background: '#121917',
      card: '#1b2420',
      field: '#121917',
      muted: '#29352e',
      border: '#344138',
      input: '#7b8d7f',
      primary: '#a6d4bd',
      accent: '#d9bd8c',
    });
    expect(theme.radius).toBeUndefined();
  });

  it('emits light and dark blocks, each with its own ambient backdrop', () => {
    const [light, dark] = themeToCss(theme).split('\n\n');
    expect(light).toMatch(/^\.theme-platform \{/u);
    expect(dark).toMatch(/^\.dark\.theme-platform, \.dark \.theme-platform \{/u);
    expect(light).toContain('--color-field: #ffffff;');
    expect(dark).toContain('--color-field: #121917;');
    expect(light).toContain('--theme-ambient: radial-gradient(');
    expect(dark).toContain('--theme-ambient: radial-gradient(');
    expect(theme.ambient!.light).not.toBe(theme.ambient!.dark);
  });

  it('appears in the manifest as validated and AA-proven', () => {
    expect(emitThemesManifest(THEMES)[0]).toMatchObject({ id: 'platform', status: 'validated', contrastAA: true });
  });
});

describe('the ocharo theme', () => {
  const theme = getTheme('ocharo')!;

  it('is an AA-proven candidate with the large radius', () => {
    expect(theme.name).toBe('Ocharo');
    expect(theme.status).toBe(ThemeStatus.Candidate);
    expect(theme.radius).toBe('lg');
    expect(theme.tags).toEqual(expect.arrayContaining(['turquoise', 'terracotta', 'glass']));
    for (const token of SemanticTokens) {
      expect(theme.light[token], `light \`${token}\``).toMatch(/^#[0-9a-f]{6}$/u);
      expect(theme.dark[token], `dark \`${token}\``).toMatch(/^#[0-9a-f]{6}$/u);
    }
    expect(theme.meta, theme.meta.failures?.join('; ')).toEqual({ contrastAA: true });
  });

  it('carries the approved Samarkand Turquoise values', () => {
    expect(theme.light).toMatchObject({
      background: '#f5f1ea',
      card: '#fffcf7',
      popover: '#fffcf7',
      foreground: '#13262d',
      'muted-foreground': '#55666c',
      primary: '#0e6a86',
      'primary-foreground': '#ffffff',
      'primary-soft': '#dff0f3',
      accent: '#b8532e',
      border: '#e0d8cb',
      ring: '#0e6a86',
      // Approved #b8ab95, moved in lightness only to clear its declared pairs over `background`.
      input: '#8e816c',
      'border-strong': '#8e816c',
      'primary-soft-foreground': '#00516b',
    });
    expect(theme.dark).toMatchObject({
      background: '#062a35',
      card: '#0c3a48',
      popover: '#0c3a48',
      foreground: '#e9f6f8',
      'muted-foreground': '#9fc4cc',
      primary: '#7fd6e8',
      'primary-foreground': '#062a35',
      'primary-soft': '#12505f',
      'primary-soft-foreground': '#b0ecf8',
      accent: '#f0a07c',
      border: '#1b5566',
      input: '#508c9d',
      'border-strong': '#508c9d',
      ring: '#7fd6e8',
    });
  });

  it('no longer carries the raspberry-and-ink or Studio pomegranate candidates', () => {
    const values = [...Object.values(theme.light), ...Object.values(theme.dark)];
    for (const retired of ['#8b2459', '#c24783', '#7a3944', '#daa0aa', '#f1f0eb', '#242b29']) {
      expect(values).not.toContain(retired);
    }
  });

  it('paints the approved turquoise-and-terracotta backdrop in both modes', () => {
    expect(theme.ambient).toEqual({
      light:
        'radial-gradient(ellipse 70rem 42rem at 0% 0%, #0e6a8616, transparent 72%), ' +
        'radial-gradient(ellipse 58rem 42rem at 100% 10%, #d0703c16, transparent 74%)',
      dark:
        'radial-gradient(ellipse 70rem 42rem at 0% 0%, #1aa0b840, transparent 72%), ' +
        'radial-gradient(ellipse 58rem 42rem at 100% 10%, #d8784a2a, transparent 74%)',
    });
    const [light, dark] = themeToCss(theme).split('\n\n');
    expect(light).toMatch(/^\.theme-ocharo \{/u);
    expect(dark).toMatch(/^\.dark\.theme-ocharo, \.dark \.theme-ocharo \{/u);
    expect(light).toContain('--color-primary: #0e6a86;');
    expect(dark).toContain('--color-primary: #7fd6e8;');
    expect(light).toContain(`--theme-ambient: ${theme.ambient!.light};`);
    expect(dark).toContain(`--theme-ambient: ${theme.ambient!.dark};`);
  });

  it('appears in the manifest as an AA-proven candidate', () => {
    expect(emitThemesManifest(THEMES).find((entry) => entry.id === 'ocharo')).toMatchObject({
      status: 'candidate',
      contrastAA: true,
    });
  });

  it('emits the approved frame glass in both modes, the sidebar clear, the highlight inside every shadow', () => {
    const [light, dark] = themeToCss(theme).split('\n\n');
    for (const line of [
      '--glass-fill: #fffcf7db;',
      '--glass-side-fill: transparent;',
      '--blur: 16px;',
      '--glass-edge: #13262d1f;',
      '--glass-highlight: #ffffffd9;',
      '--glass-shadow: 0 10px 30px #0e6a861c, inset 0 1px 0 var(--glass-highlight);',
      '--glass-bottom-shadow: 0 -10px 30px #0e6a861c, inset 0 1px 0 var(--glass-highlight);',
    ]) {
      expect(light).toContain(line);
    }
    for (const line of [
      '--glass-fill: #0c3a48e0;',
      '--glass-side-fill: transparent;',
      '--blur: 16px;',
      '--glass-edge: #b4eef82e;',
      '--glass-highlight: #dcf8fc1f;',
      '--glass-shadow: 0 12px 32px #01182259, inset 0 1px 0 var(--glass-highlight);',
      '--glass-bottom-shadow: 0 -12px 32px #01182259, inset 0 1px 0 var(--glass-highlight);',
    ]) {
      expect(dark).toContain(line);
    }
    expect(light).not.toContain('--glass-menu-');
  });
});

describe('the platform frame glass', () => {
  it("emits Wheelhouse's chrome material per mode and leaves the sidebar clear", () => {
    const [light, dark] = themeToCss(getTheme('platform')!).split('\n\n');
    for (const line of [
      '--glass-fill: #ffffffdb;',
      '--glass-side-fill: transparent;',
      '--blur: 16px;',
      '--glass-edge: #24433224;',
      '--glass-highlight: #ffffffd9;',
      '--glass-shadow: 0 10px 30px #203b2910, inset 0 1px 0 var(--glass-highlight);',
      '--glass-bottom-shadow: 0 -10px 30px #203b2910, inset 0 1px 0 var(--glass-highlight);',
    ]) {
      expect(light).toContain(line);
    }
    for (const line of [
      '--glass-fill: #1b2420e6;',
      '--glass-side-fill: transparent;',
      '--blur: 16px;',
      '--glass-edge: #c1dfcb26;',
      '--glass-highlight: #d5ead91a;',
      '--glass-shadow: 0 12px 32px #00000024, inset 0 1px 0 var(--glass-highlight);',
      '--glass-bottom-shadow: 0 -12px 32px #00000024, inset 0 1px 0 var(--glass-highlight);',
    ]) {
      expect(dark).toContain(line);
    }
    /* Menus keep the chrome fill and the SDK's own shadow: Wheelhouse draws them opaque. */
    expect(light).not.toContain('--glass-menu-');
  });
});

describe('a theme without glass strength', () => {
  it('emits no glass properties, so the surfaces keep the SDK glass', () => {
    for (const id of ['frost', 'bento-deck']) {
      const css = themeToCss(getTheme(id)!);
      expect(css, id).not.toContain('--glass-');
      expect(css, id).not.toContain('--blur');
    }
  });

  it('emits the blur radius and saturation under the blur axis names, never as glass properties', () => {
    const theme = {
      ...getTheme('ocharo')!,
      glass: { light: { blur: '20px', saturate: '140%' }, dark: { blur: '20px' } },
    };
    const [light] = themeToCss(theme).split('\n\n');
    expect(light).toContain('--blur: 20px;');
    expect(light).toContain('--blur-saturate: 140%;');
    expect(light).not.toMatch(/--glass-(blur|saturate)/);
  });
});

describe('readableForeground', () => {
  it('picks the text pole with more contrast, and reads AA on saturated fills', () => {
    for (const fill of ['#1e3a8a', '#b91c1c', '#15803d', '#7c3aed', '#fde68a', '#e0f2fe', '#f97316']) {
      const text = readableForeground(fill)!;
      const ratio = contrastRatio(parseColor(text)!, parseColor(fill)!);
      expect(ratio, fill).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('returns null for colors the engine cannot parse', () => {
    expect(readableForeground('var(--brand)')).toBeNull();
    expect(readableForeground('rebeccapurple')).toBeNull();
    expect(readableForeground(undefined)).toBeNull();
  });
});

describe('SurfaceFinish', () => {
  it('names the two finishes a seed takes, and leaves `SurfaceStyle` to the named surface styles', () => {
    expect(Object.values(SurfaceFinish)).toEqual(['soft', 'crisp']);
    expect('SurfaceStyle' in themesBarrel).toBe(false);
  });

  it('tags a generated theme with the finish its seed names, crisp by default', () => {
    const seed = { id: 'finish-seed', name: 'Finish Seed', primaryHue: 265 };
    expect(generateTheme({ ...seed, surface: SurfaceFinish.Soft }).tags).toContain('soft');
    expect(generateTheme(seed).tags).toContain('crisp');
  });
});

describe('validatedThemes', () => {
  // Guard: the candidate half of `validatedThemes()` is dead code (every resolved candidate is stamped `candidate`).
  it('validatedThemes lists only the authored validated themes, before and after candidates resolve', () => {
    const authored = THEMES.filter((theme) => theme.status === ThemeStatus.Validated).map((theme) => theme.id);
    const before = validatedThemes().map((theme) => theme.id);
    expect(before).toEqual(authored);
    expect(before.length).toBeGreaterThan(0);
    for (const entry of ThemeCatalog) void getTheme(entry.id);
    expect(THEMES.length).toBeGreaterThan(before.length);
    expect(validatedThemes().map((theme) => theme.id)).toEqual(authored);
    expect(candidateThemes().every((theme) => !before.includes(theme.id))).toBe(true);
  });
});
