import type { InlineSide, Side } from '../../../foundation/styles';

/** Defines the window edge a `Drawer` sits at; the start and end edges mirror in a right-to-left page. */
export type DrawerSide = InlineSide | Extract<Side, typeof Side.Top | typeof Side.Bottom>;
