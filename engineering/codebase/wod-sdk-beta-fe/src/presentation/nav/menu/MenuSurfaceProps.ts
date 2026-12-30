import type { SurfaceElevation, SurfacePadding, SurfaceRadius, Tone, SurfaceVariant } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the look props every menu surface takes. */
export interface MenuSurfaceProps extends /* @vue-ignore */ Omit<NativeElementAttributes, 'onKeydown'> {
  /** The visual recipe. Default `raised`. */
  readonly variant?: SurfaceVariant;

  /** The color tone the recipe is tinted with. */
  readonly tone?: Tone;

  /** The corner rounding. Default `md`. */
  readonly radius?: SurfaceRadius;

  /** The inner spacing step. Default `xs`. */
  readonly padding?: SurfacePadding;

  /** The shadow depth. Default the recipe's own. */
  readonly elevation?: SurfaceElevation;
}
