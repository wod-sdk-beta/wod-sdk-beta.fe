import { GradientType } from './GradientType';

/** Defines one color stop of a gradient. */
export interface GradientStop {
  /** The stop color, `#RRGGBB`. */
  readonly color: string;

  /** The position along the gradient, `0..1`. */
  readonly offset: number;
}

/** Defines what both projections share. */
interface GradientBase {
  /** The color stops in order, the start and the end. */
  readonly stops: ReadonlyArray<GradientStop>;
}

/** Defines a directional gradient. */
export interface LinearGradient extends GradientBase {
  /** The linear discriminant. */
  readonly type: typeof GradientType.Linear;

  /** The direction in degrees: `0` left to right, `90` top to bottom. */
  readonly angle: number;
}

/** Defines a center-out gradient. */
export interface RadialGradient extends GradientBase {
  /** The radial discriminant. */
  readonly type: typeof GradientType.Radial;

  /** The extent, `0..1` of half the canvas. */
  readonly radius: number;
}

/** Defines a foreground gradient, linear or radial. */
export type Gradient = LinearGradient | RadialGradient;

/** Returns the gradient with the color of one stop replaced. */
function withStop(gradient: Gradient, index: number, color: string): Gradient {
  const stops = gradient.stops.map((stop, i) => (i === index ? { ...stop, color } : stop));
  return { ...gradient, stops };
}

/** Returns the gradient with its colors reversed, each offset kept. */
function reverseStops(gradient: Gradient): Gradient {
  const last = gradient.stops.length - 1;
  const stops = gradient.stops.map((stop, i) => ({ ...stop, color: gradient.stops[last - i]!.color }));
  return { ...gradient, stops };
}

/** Returns the gradient with its angle set; a radial one is unchanged. */
function withAngle(gradient: Gradient, angle: number): Gradient {
  return gradient.type === GradientType.Linear ? { ...gradient, angle } : gradient;
}

/** Returns the gradient with its radius set; a linear one is unchanged. */
function withRadius(gradient: Gradient, radius: number): Gradient {
  return gradient.type === GradientType.Radial ? { ...gradient, radius } : gradient;
}

/** Returns the gradient as `type`, keeping its stops and taking the new field from `defaults`. */
function withType(
  gradient: Gradient,
  type: GradientType,
  defaults: { readonly angle: number; readonly radius: number },
): Gradient {
  if (gradient.type === type) return gradient;
  return type === GradientType.Linear
    ? { type: GradientType.Linear, angle: defaults.angle, stops: gradient.stops }
    : { type: GradientType.Radial, radius: defaults.radius, stops: gradient.stops };
}

/** Creates a linear gradient, its angle in degrees. */
function linear(stops: ReadonlyArray<GradientStop>, angle: number): LinearGradient {
  return { type: GradientType.Linear, angle, stops };
}

/** Creates a radial gradient, its radius `0..1`. */
function radial(stops: ReadonlyArray<GradientStop>, radius: number): RadialGradient {
  return { type: GradientType.Radial, radius, stops };
}

/** Creates a linear gradient of two colors at offsets 0 and 1. */
function twoStop(start: string, end: string, angle: number): LinearGradient {
  return linear(
    [
      { color: start, offset: 0 },
      { color: end, offset: 1 },
    ],
    angle,
  );
}

/** The operations on a `Gradient` value. */
export const Gradient = {
  linear,
  twoStop,
  radial,
  withStop,
  reverseStops,
  withAngle,
  withRadius,
  withType,
};
