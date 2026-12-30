# Themes

A theme engine: it derives light and dark token sets from an OKLCH seed, applies a curated theme by name,
validates any theme for WCAG AA and emits the scoped CSS and the JSON manifest.

```ts
import { THEMES, getTheme, generateTheme } from '@wod-sdk-beta/fe/foundation/themes';
```

Add `theme-{id}` to a root element to apply a theme, and toggle `.dark` for dark mode. The matching stylesheet ships at
`@wod-sdk-beta/fe/themes.css`. The module is in the foundation layer, so it imports nothing above it.

## Notes on `Css.ts`

The emitted CSS overrides the library's semantic `--color-*` variables, and the optional `--radius-*` ones, under
`theme-{id}`, so every Tailwind utility (`bg-primary`, `text-foreground` and the rest) resolves to the theme's values.
Dark mode reuses the library's variant: `.dark.theme-{id}`, with `.dark` on the same element or an ancestor.

## Notes on `Generate.ts`

`generateTheme(seed)` returns a resolved, validated `Theme` with a light and a dark `TokenSet`. The output depends only
on the seed; there is no `Math.random`.

1. Neutral ramp: low-chroma lightness steps, hue and chroma biased by `neutralTemp`; `surface` widens or narrows the
   steps. It drives background, card, popover, field, muted, border, input and the `*-foreground` tokens.
2. Primary: from `primaryHue` at a readable chroma; the soft step is a high-lightness, low-chroma tint; foregrounds are
   nudged until they clear AA.
3. Accent: the primary hue rotated per `accentMode`.
4. Status: success, warning, destructive and info, anchored to canonical hues and chroma-harmonized to the primary.

Every `*-foreground` is paired with its surface and moved in lightness until it clears its WCAG AA threshold.

## Notes on `Oklch.ts`

A dependency-free color engine for what the generator and the validator need:

- OKLCH to and from linear sRGB, gamma sRGB and hex
- WCAG 2.1 relative luminance and contrast ratio
- gamut helpers: the in-gamut check and the chroma clamp

OKLCH is the cylindrical form of OKLab (Björn Ottosson, 2020): L in [0, 1] is perceptual lightness, C >= 0 is chroma and
H in [0, 360) is hue in degrees. Tokens are written as CSS `oklch(L C H)` strings; the sRGB conversion serves only the
contrast math, because WCAG is defined on sRGB luminance.

## Notes on `Registry.ts`

About 24 named presets, each authored as a `ThemeSeed` and expanded through `generateTheme`, so the catalog is
validated the way an app's own theme is. The names nod to well-known palettes, but the colors are generated: a seed
captures the hue family, neutral temperature, accent scheme and surface character. `THEMES` resolves and caches entries
on first access; `getTheme(id)` looks one up.

## Notes on `Tokens.ts`

The tokens mirror exactly the semantic `--color-*` properties of `src/index.css` (the `@theme` block and its `.dark`
overrides). A theme supplies a value for every key in both modes, and the CSS emitter writes them back as
`--color-{key}`. A semantic token added to `index.css` needs the matching key here, and the generator has to produce it.

## Notes on `Validate.ts`

A theme passes when every `-foreground` clears AA against its surface or base in both modes: text pairs need 4.5:1, and
input boundaries and focus indicators need 3:1 against each declared neutral host surface.

## Notes on `Authored.ts`

Authored palettes.

- Platform: the shared theme of the WoD platform apps, taken from Wheelhouse's live chalk and forest palette and
  validated there: forest actions on warm chalk, pine charcoal at night, under a faint forest-and-gold backdrop. Every
  value is locked. A few foregrounds and the strong border moved in lightness only, by the least that clears the SDK's
  contrast pairs; a comment beside each gives its Wheelhouse original.
- Glass Harbor, Frost, Bento Deck and Harbor Frost: the Wheelhouse design directions. Surfaces, fills and borders are
  authored verbatim; text and required indicators pass through `ensureForegroundContrast`, because this SDK checks
  placeholders, input boundaries and translucent tones. The glass directions carry an `ambient` backdrop for
  `surface-ambient`.
- Smart QR: brand fills and neutral backgrounds preserve the app's colors; foreground tokens were corrected for the
  SDK's text, placeholder and glass contrast pairs and await visual review in the app.
- Ocharo (Samarkand Turquoise, approved 2026-11-20, candidate 4 of that round): dome-turquoise actions and a terracotta
  accent on warm paper and ink (light) and deep teal surfaces, never black or neutral graphite (dark), under an ambient
  gradient and glass. Approved values are verbatim except where a comment gives the original: those moved in lightness
  only, by the least that clears the declared pairs. The approval left muted, subtle, inverse, field, the status families
  and the soft and strong neutrals open; they are derived in the same turquoise and terracotta hue family.

Smart QR and Ocharo stay candidates until a shipping app validates them through the registry.

## Notes on `Pool.ts`

A large candidate pool with the contract of `ThemeSeeds` in `Registry.ts`: every entry is a `ThemeSeed` expanded through
`generateTheme` and stamped `status: "candidate"`. The seeds are vibes, not literal clones.

1. Named: developer, editor and brand palettes not already in the curated set, one seed each, the hue chosen to evoke the
   palette's signature color. Approximate OKLCH degrees: 25 red, 45 orange, 75 amber or olive, 110 chartreuse,
   145 green, 165 emerald or teal, 195 teal or cyan, 225 azure, 255 indigo, 285 violet, 320 magenta, 350 pink or rose.
   Ids are kebab-case and unique against the curated set and `smart-qr`.
2. Spectrum: hues about every 24 degrees, each with a few accent modes, neutral temperatures and surfaces, so any brand
   hue an app picks has a near neighbour. Ids are `spectrum-{hue}-{accentInitial}{tempInitial}`, for example
   `spectrum-204-ac` (hue 204, analogous, cool). A name is the hue's color family and a descriptor.

`Registry.ts` appends `PoolSeeds` after the curated seeds, so the order is `smart-qr`, the curated candidates, then the
pool.
