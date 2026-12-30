import {
  Announce,
  AnchoredPositioner,
  ColorModeProvider,
  Direction,
  DirectionProvider,
  DismissableLayer,
  FocusScope,
  FormControlProvider,
  Portal,
  Presence,
  Primitive,
  RovingFocusGroup,
  ScrollLockProvider,
  ScrollViewport,
  Slottable,
  SwapTransition,
  VisuallyHidden,
} from '@src/foundation/primitives';
import { smokeCase, type SmokeCase } from '../../../support/Smoke';

/**
 * Every component `@wod-sdk-beta/fe/foundation/primitives` exports, as smoke cases.
 *
 * This is the L2 headless layer every presentation component composes over, so a primitive that
 * stops mounting or stops surviving SSR breaks the groups above it wholesale rather than one
 * component at a time — which is what earns it its own sweep rather than coverage-by-proxy.
 */
export const primitivesCases: ReadonlyArray<SmokeCase> = [
  smokeCase('Primitive', Primitive, {}, { slot: true }),
  smokeCase('Slottable', Slottable, {}, { slot: true }),
  smokeCase('Portal', Portal, {}, { slot: true }),
  smokeCase('VisuallyHidden', VisuallyHidden, {}, { slot: true }),
  smokeCase('Presence', Presence, { isPresent: true }, { slot: true }),
  smokeCase('SwapTransition', SwapTransition, {}, { slot: true }),
  smokeCase('DirectionProvider', DirectionProvider, { dir: Direction.Ltr }, { slot: true }),
  smokeCase('FocusScope', FocusScope, {}, { slot: true }),
  smokeCase('DismissableLayer', DismissableLayer, {}, { slot: true }),
  smokeCase('AnchoredPositioner', AnchoredPositioner, { anchor: null }, { slot: true }),
  smokeCase('RovingFocusGroup', RovingFocusGroup, {}, { slot: true }),
  smokeCase('FormControlProvider', FormControlProvider, {}, { slot: true }),
  smokeCase('ScrollLockProvider', ScrollLockProvider, {}, { slot: true }),
  smokeCase('ScrollViewport', ScrollViewport, {}, { slot: true }),
  smokeCase('Announce', Announce, {}, { slot: true }),
  smokeCase('ColorModeProvider', ColorModeProvider, {}, { slot: true }),
];
