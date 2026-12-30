import { inject, type InjectionKey } from 'vue';

import { ColorMode, ColorModePreference } from '../../styles/enums/ColorMode';

export { ColorMode, ColorModePreference };

/** Defines what the colour-mode provider shares with its subtree. */
export interface ColorModeContextValue {
  /** The active mode. A reactive property — read it, never destructure it. */
  readonly mode: ColorMode;
  /** Whether the mode follows the OS preference rather than a person's choice. Reactive, like `mode`. */
  readonly followsSystem: boolean;
  readonly setMode: (mode: ColorMode) => void;
  /** Hands the mode back to the OS preference and remembers that choice. */
  readonly followSystem: () => void;
  readonly toggle: () => void;
}

/** Identifies the colour-mode context. */
export const ColorModeKey: InjectionKey<ColorModeContextValue> = Symbol('wod.colorMode');

/** Reads the surrounding colour-mode context, a reactive object to keep whole. */
export function useColorMode(): ColorModeContextValue {
  const context = inject(ColorModeKey, null);
  if (!context) throw new Error('useColorMode must be used within a <ColorModeProvider>.');
  return context;
}
