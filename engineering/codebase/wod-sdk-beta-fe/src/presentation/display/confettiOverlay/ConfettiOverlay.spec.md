# ConfettiOverlay

Renders a burst of SVG confetti particles, animated by rAF from an imperative `fire()`.

Source: [ConfettiOverlay.vue](ConfettiOverlay.vue).

Public import: `import { ConfettiOverlay } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- The burst is an `aria-hidden` SVG in a portal, over the page and transparent to the pointer; it exists only while particles fly.
- Reduced motion fires nothing, and turning it on clears a burst in flight.
- The frame loop ends when the last particle falls out of view or outlives `lifetimeMs`, and on unmount, after which `fire()` does nothing.
- It renders no element of its own, so fallthrough attributes are dropped.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `particleCount` | `number` | no | `60` | The particles of one burst. |
| `colors` | `ReadonlyArray<string>` | no | six hues | The colours the particles are drawn from. |
| `gravity` | `number` | no | `1200` | The downward pull, in px per second squared. |
| `spread` | `number` | no | `60` | The width of the burst cone, in degrees. |
| `velocity` | `number` | no | `500` | The launch speed, in px per second. |
| `lifetimeMs` | `number` | no | `3000` | The longest a particle lives, in ms. |
| `origin` | `ConfettiOverlayOrigin` | no | viewport middle | The point a burst starts from, in viewport px. |
| `canAutoFire` | `boolean` | no | `undefined` | Fires on mount and whenever it turns on, for one-shot confetti on a route landing. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ fire(options?) }` (`ConfettiOverlayHandle`). The options override `particleCount`, `colors`, `spread`, `velocity` and `origin` for that burst.

## Verification

- Behaviour: [ConfettiOverlay.dom.test.ts](../../../../tests/unit/presentation/display/ConfettiOverlay.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
