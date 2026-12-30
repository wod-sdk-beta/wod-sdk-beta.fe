/* The semantic token contract, one key per `--color-*` property of `index.css`. */

/** The six tone families that each carry base / -foreground / -soft / -soft-foreground. */
export const ToneFamilies = ['primary', 'accent', 'destructive', 'info', 'success', 'warning'] as const;

/** Defines the name of a tone family. */
export type ToneFamilyName = (typeof ToneFamilies)[number];

/** Surface + chrome tokens (everything that isn't one of the tone families). */
export const SurfaceTokens = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'field',
  'muted',
  'muted-foreground',
  'subtle-foreground',
  'inverse',
  'inverse-foreground',
  'border',
  'border-strong',
  'input',
  'ring',
] as const;

/** The four slot suffixes every tone family expands into. */
type ToneSlotSuffix = '' | '-foreground' | '-soft' | '-soft-foreground';

/** A single tone family expanded to its four token keys, e.g. `primary | primary-foreground | …`. */
type ToneFamilyTokens<F extends string> = F extends string ? `${F}${ToneSlotSuffix}` : never;

/** Every semantic token key: the surface ones and four per tone family. */
export type SemanticToken = (typeof SurfaceTokens)[number] | ToneFamilyTokens<ToneFamilyName>;

/** A complete set of color values — one CSS color string per semantic token. */
export type TokenSet = Record<SemanticToken, string>;

/** Optional radius scale a theme may carry (maps to `--radius-{md,lg,xl}`). */
export interface RadiusScale {
  readonly md: string;
  readonly lg: string;
  readonly xl: string;
}

/** The four slots of one tone family. */
export interface ToneSlots {
  readonly base: string;
  readonly foreground: string;
  readonly soft: string;
  readonly softForeground: string;
}

/** Every token key in order, built from the constants of the type. */
export const SemanticTokens: ReadonlyArray<SemanticToken> = [
  ...SurfaceTokens,
  ...ToneFamilies.flatMap((f) => [f, `${f}-foreground`, `${f}-soft`, `${f}-soft-foreground`] as Array<SemanticToken>),
];

/** Write a tone family's four slots into a partial token set under the family's keys. */
export function applyToneSlots(target: Partial<TokenSet>, family: ToneFamilyName, slots: ToneSlots): void {
  target[family] = slots.base;
  target[`${family}-foreground`] = slots.foreground;
  target[`${family}-soft`] = slots.soft;
  target[`${family}-soft-foreground`] = slots.softForeground;
}
