# BackdropOverlay

Renders a shade over the whole window, behind an overlay.

Source: [BackdropOverlay.vue](BackdropOverlay.vue).

Public import: `import { BackdropOverlay } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Closing plays the fade before the backdrop unmounts; reduced motion skips it.
- It takes no click of its own and locks no scroll: the overlay above it owns both.
- Attributes, `class` and `style` reach the backdrop; a caller's `pointer-events` style wins.

## Props

| Prop            | Type                           | Required | Default | Meaning                                                              |
| --------------- | ------------------------------ | -------- | ------- | -------------------------------------------------------------------- |
| `isOpen`        | `boolean`                      | no       | `true`  | The open state; closing plays the fade before the backdrop unmounts. |
| `isBlurred`     | `boolean`                      | no       | `false` | Blurs what is behind the backdrop.                                   |
| `pointerEvents` | `BackdropOverlayPointerEvents` | no       | `auto`  | Whether the backdrop takes the pointer or lets clicks through.       |
| `isInline`      | `boolean`                      | no       | `false` | Renders in place instead of in a portal.                             |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                               |
| --------- | --------------------- | ------------------------------------- |
| `default` | `default?(): unknown` | The backdrop content; normally empty. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- [BackdropOverlay.dom.test.ts](../../../../tests/unit/presentation/overlays/BackdropOverlay.dom.test.ts) — the portal and in-place renders, the pointer, the blur, forwarding.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
