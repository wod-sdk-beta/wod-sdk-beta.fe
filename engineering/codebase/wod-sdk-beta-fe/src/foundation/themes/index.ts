/* The theme engine: OKLCH seeds to validated light and dark token sets, curated themes and their CSS. */

// Color engine
export { Oklch } from './Oklch';
export type { Oklch as OklchColor } from './Oklch';
export {
  normalizeHue,
  isInSrgbGamut,
  clampChromaToGamut,
  oklchToHex,
  oklchToCss,
  parseColor,
  relativeLuminance,
  contrastRatio,
  contrastRatioCss,
} from './Oklch';

// Token contract
export type { SemanticToken, TokenSet, RadiusScale, ToneFamilyName, ToneSlots } from './Tokens';
export { SemanticTokens, SurfaceTokens, ToneFamilies, applyToneSlots } from './Tokens';

// Theme + seed shapes
export type { Theme, ThemeAmbient, ThemeGlass, ThemeGlassTokens, ThemeMeta, ThemeRadius, ThemeSeed } from './Theme';
// Const-object enums + a type of the same name (value + type export).
export { ThemeStatus, NeutralTemp, AccentMode, SurfaceFinish } from './Theme';

// Generator
export { generateTheme } from './Generate';
export { readableForeground } from './ReadableForeground';

// Validator
export { validateTheme, contrastPairs, contrastPairRatio, AaText, AaUi, type ContrastPair } from './Validate';

// CSS / manifest emitters
export { themeToCss, emitAllThemesCss, emitThemesManifest, type ThemeManifestEntry } from './Css';

// Curated registry
export { THEMES, ThemeSeeds, ThemeIds, ThemeCatalog, getTheme, validatedThemes, candidateThemes } from './Registry';
