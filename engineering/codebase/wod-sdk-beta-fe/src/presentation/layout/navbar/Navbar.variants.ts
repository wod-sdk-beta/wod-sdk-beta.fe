import {
  tv,
  SurfaceBlur,
  SurfaceStyle,
  type ControlSize,
  type Orientation,
  type VariantProps,
} from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the element a `Navbar` renders as. */
export const NavbarElement = {
  /** Refers to a `<header>`, a banner landmark at page level. */
  Header: 'header',
  /** Refers to a `<div>`, no landmark, for a bar inside a host that already is the banner. */
  Div: 'div',
} as const;

export type NavbarElement = (typeof NavbarElement)[keyof typeof NavbarElement];

/** Defines the surface a `Navbar` paints. A `tone` overrides it with the tinted subtle surface. */
export const NavbarVariant = {
  /** Refers to the opaque card surface. */
  Solid: 'solid',
  /** Refers to the theme's translucent, blurred glass, opaque where blur or transparency is unavailable. */
  Glass: 'glass',
  /** Refers to no surface; the page shows through. */
  Transparent: 'transparent',
} as const;

export type NavbarVariant = (typeof NavbarVariant)[keyof typeof NavbarVariant];

/** Contains the surface classes of a top bar per variant; glass is the theme's chrome material. */
export const NavbarSurfaceClass: Record<NavbarVariant, string> = {
  solid: 'bg-card',
  glass: `${SurfaceStyle.Glass} ${SurfaceBlur.Default} border-glass-edge shadow-(--glass-shadow)`,
  transparent: 'bg-transparent',
};

/** Contains the surface classes of a sidebar per variant; glass is the theme's side material. */
export const SidebarSurfaceClass: Record<NavbarVariant, string> = {
  solid: 'bg-card',
  glass: `${SurfaceStyle.GlassSide} ${SurfaceBlur.Default} border-glass-edge`,
  transparent: 'bg-transparent',
};

/** Contains the surface and top-border classes of a phone's bottom bar per variant; glass casts its shadow up. */
export const BottomNavSurfaceClass: Record<NavbarVariant, string> = {
  solid: 'border-border bg-background',
  glass: `${SurfaceStyle.Glass} ${SurfaceBlur.Default} border-glass-edge shadow-(--glass-bottom-shadow)`,
  transparent: 'border-border bg-transparent',
};

/** Provides the band's height, direction and pinning for `Navbar`. */
export const navbarVariants = tv({
  base: 'w-full',
  variants: {
    /* A top bar spans the width at its band height; a rail spans the height as a column. */
    orientation: {
      horizontal: '',
      vertical: 'flex h-full flex-col',
    },
    isSticky: {
      true: 'sticky top-0 z-sticky',
      false: '',
    },
    height: {
      sm: 'h-12',
      md: 'h-14',
      lg: 'h-16',
    },
  },
  compoundVariants: [
    /* A rail is as tall as its container; the band heights apply to top bars only. */
    { orientation: 'vertical', height: ['sm', 'md', 'lg'], class: 'h-full' },
  ],
  defaultVariants: {
    orientation: 'horizontal',
    isSticky: false,
    height: 'md',
  },
});

export type NavbarVariants = VariantProps<typeof navbarVariants>;

/* Compile-time lock: enum values are the recipe's keys. */
const _assertNavbarHeight: AssertExact<ControlSize, NonNullable<NavbarVariants['height']>> = true;
const _assertNavbarOrientation: AssertExact<Orientation, NonNullable<NavbarVariants['orientation']>> = true;
void _assertNavbarHeight;
void _assertNavbarOrientation;
