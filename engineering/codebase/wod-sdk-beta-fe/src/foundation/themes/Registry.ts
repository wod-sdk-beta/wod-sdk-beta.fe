/* The curated theme registry, each preset expanded through `generateTheme` and cached on first read. */

import type { Theme, ThemeSeed } from './Theme';
import { AccentMode, NeutralTemp, SurfaceFinish, ThemeStatus } from './Theme';
import { generateTheme } from './Generate';
import { AuthoredThemes } from './constants/Authored';
import { PoolSeeds } from './constants/Pool';

/** The authoring seeds. Order here = order in `THEMES` and the emitted stylesheet. */
export const ThemeSeeds: ReadonlyArray<ThemeSeed> = [
  {
    id: 'wod',
    name: 'WoD',
    description: 'House blue — the @wod-beta/ui default vibe, regenerated in OKLCH.',
    tags: ['brand', 'default'],
    primaryHue: 264,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Deep indigo on cool slate — calm, focused, low-glare.',
    tags: ['cool', 'calm'],
    primaryHue: 268,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Triadic,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'slate',
    name: 'Slate',
    description: 'Neutral steel-blue brand on balanced greys — quiet and professional.',
    tags: ['neutral', 'professional'],
    primaryHue: 235,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Complementary,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'ocean',
    name: 'Ocean',
    description: 'Azure brand with a teal accent over cool neutrals.',
    tags: ['cool', 'fresh'],
    primaryHue: 222,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'forest',
    name: 'Forest',
    description: 'Pine green brand, warm-leaning neutrals, earthy accent.',
    tags: ['nature', 'warm'],
    primaryHue: 150,
    neutralTemp: NeutralTemp.Warm,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'emerald',
    name: 'Emerald',
    description: 'Vivid green-teal brand on crisp cool greys.',
    tags: ['nature', 'cool'],
    primaryHue: 165,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Complementary,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'sunset',
    name: 'Sunset',
    description: 'Warm orange brand with a violet accent — energetic dusk palette.',
    tags: ['warm', 'vibrant'],
    primaryHue: 42,
    neutralTemp: NeutralTemp.Warm,
    accentMode: AccentMode.Complementary,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'amber',
    name: 'Amber',
    description: 'Golden brand on warm stone — cozy and grounded.',
    tags: ['warm', 'cozy'],
    primaryHue: 75,
    neutralTemp: NeutralTemp.Warm,
    accentMode: AccentMode.Triadic,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'rose',
    name: 'Rose',
    description: 'Soft crimson-pink brand with a warm neutral ground.',
    tags: ['warm', 'soft'],
    primaryHue: 12,
    neutralTemp: NeutralTemp.Warm,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'crimson',
    name: 'Crimson',
    description: 'Bold red brand on neutral greys — high-impact and direct.',
    tags: ['warm', 'bold'],
    primaryHue: 25,
    neutralTemp: NeutralTemp.Neutral,
    accentMode: AccentMode.Complementary,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'plum',
    name: 'Plum',
    description: 'Rich magenta-purple brand with a green accent.',
    tags: ['vibrant', 'cool'],
    primaryHue: 330,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Complementary,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'grape',
    name: 'Grape',
    description: 'Royal violet brand over cool neutrals, analogous accent.',
    tags: ['cool', 'vibrant'],
    primaryHue: 295,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'lavender',
    name: 'Lavender',
    description: 'Gentle violet brand, soft surfaces, low-glare.',
    tags: ['cool', 'soft'],
    primaryHue: 285,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Triadic,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'teal',
    name: 'Teal',
    description: 'Balanced teal brand with a coral accent on neutral greys.',
    tags: ['cool', 'fresh'],
    primaryHue: 195,
    neutralTemp: NeutralTemp.Neutral,
    accentMode: AccentMode.Complementary,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'cyan',
    name: 'Cyan',
    description: 'Bright cyan brand, cool neutrals, electric feel.',
    tags: ['cool', 'vibrant'],
    primaryHue: 210,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'mint',
    name: 'Mint',
    description: 'Light spring-green brand on soft cool greys.',
    tags: ['nature', 'soft'],
    primaryHue: 158,
    neutralTemp: NeutralTemp.Neutral,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'nord',
    name: 'Nord',
    description: 'Arctic blue brand on desaturated cool slate — Nord-inspired.',
    tags: ['cool', 'calm', 'muted'],
    primaryHue: 213,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'solarized',
    name: 'Solarized',
    description: 'Cyan-blue brand on warm tan neutrals — Solarized-inspired balance.',
    tags: ['warm', 'muted'],
    primaryHue: 205,
    neutralTemp: NeutralTemp.Warm,
    accentMode: AccentMode.Complementary,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'dracula',
    name: 'Dracula',
    description: 'Purple brand with a pink-magenta accent on cool neutrals — Dracula-inspired.',
    tags: ['cool', 'vibrant'],
    primaryHue: 265,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Triadic,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'gruvbox',
    name: 'Gruvbox',
    description: 'Warm orange-amber brand on retro warm neutrals — Gruvbox-inspired.',
    tags: ['warm', 'retro', 'muted'],
    primaryHue: 50,
    neutralTemp: NeutralTemp.Warm,
    accentMode: AccentMode.Analogous,
    surface: SurfaceFinish.Soft,
  },
  {
    id: 'monokai',
    name: 'Monokai',
    description: 'Lime-green brand with a magenta accent on neutral greys — Monokai-inspired.',
    tags: ['vibrant', 'neutral'],
    primaryHue: 130,
    neutralTemp: NeutralTemp.Neutral,
    accentMode: AccentMode.Complementary,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'mono',
    name: 'Mono',
    description: 'Achromatic — black/white brand on pure neutral greys. Minimal, content-first.',
    tags: ['neutral', 'minimal', 'grayscale'],
    primaryHue: 270,
    neutralTemp: NeutralTemp.Neutral,
    accentMode: AccentMode.Mono,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'graphite',
    name: 'Graphite',
    description: 'Near-mono with a faint cool-blue brand — understated and dense.',
    tags: ['neutral', 'minimal'],
    primaryHue: 240,
    neutralTemp: NeutralTemp.Cool,
    accentMode: AccentMode.Mono,
    surface: SurfaceFinish.Crisp,
  },
  {
    id: 'sand',
    name: 'Sand',
    description: 'Warm taupe brand on soft sandy neutrals — paper-like and gentle.',
    tags: ['warm', 'soft', 'minimal'],
    primaryHue: 60,
    neutralTemp: NeutralTemp.Warm,
    accentMode: AccentMode.Mono,
    surface: SurfaceFinish.Soft,
  },
];

/** Every candidate seed in emit order: the curated ones, then the pool. */
const CandidateSeeds: ReadonlyArray<ThemeSeed> = [...ThemeSeeds, ...PoolSeeds];

/** The generated presets, stamped `candidate`. */
const ResolvedCandidates = new Map<ThemeSeed, Theme>();

/** Dense array accessors defer expensive color generation until that entry is read. */
function createThemeCatalog(): ReadonlyArray<Theme> {
  const themes = [...AuthoredThemes];
  for (const seed of CandidateSeeds) {
    Object.defineProperty(themes, themes.length, {
      enumerable: true,
      get: () => {
        let resolved = ResolvedCandidates.get(seed);
        if (resolved === undefined) {
          resolved = generateTheme(seed);
          ResolvedCandidates.set(seed, resolved);
        }
        return resolved;
      },
    });
  }
  return Object.freeze(themes);
}

/** Validated themes first, then candidates, which is the order of the emitted stylesheet. */
export const THEMES: ReadonlyArray<Theme> = createThemeCatalog();

/** Look up a theme by id. Returns `undefined` when absent. */
export function getTheme(id: string): Theme | undefined {
  const index = ThemeIds.indexOf(id);
  return index < 0 ? undefined : THEMES[index];
}

/** Themes proven against a real app surface (`status === "validated"`). */
export function validatedThemes(): ReadonlyArray<Theme> {
  // Only the authored themes can be validated: a seed resolves to a theme stamped `candidate` (see `Generate.ts`).
  return AuthoredThemes.filter((theme) => theme.status === ThemeStatus.Validated);
}

/** Engine-proven curated presets not yet app-validated (`status === "candidate"`). */
export function candidateThemes(): ReadonlyArray<Theme> {
  return THEMES.filter((t) => t.status === ThemeStatus.Candidate);
}

/** Ids of all curated themes, in registry order. */
export const ThemeIds: ReadonlyArray<string> = [
  ...AuthoredThemes.map((theme) => theme.id),
  ...CandidateSeeds.map((seed) => seed.id),
];

/** Lightweight catalog metadata; reading this list does not generate candidate colors. */
export const ThemeCatalog: ReadonlyArray<Pick<Theme, 'id' | 'name' | 'status'>> = [
  ...AuthoredThemes.map(({ id, name, status }) => ({ id, name, status })),
  ...CandidateSeeds.map(({ id, name }) => ({ id, name, status: ThemeStatus.Candidate })),
];
