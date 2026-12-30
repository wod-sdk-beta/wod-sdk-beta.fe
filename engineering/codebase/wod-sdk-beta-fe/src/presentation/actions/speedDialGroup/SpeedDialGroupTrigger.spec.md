# SpeedDialGroupTrigger

Renders the speed dial's pinned FAB, swapping its glyph as the dial opens and closes.

Source: [SpeedDialGroupTrigger.vue](SpeedDialGroupTrigger.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- The FAB carries a generated `id`, which names the dial's menu; an `id` from the caller wins. Its name is the caller's
  `aria-label`, else `Toggle actions` (`SpeedDialGroupTrigger.label`).
- Mount within the owner supplying `useSpeedDialContext`; a compound part is not an independent root.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

Inherited contracts: `extends /* @vue-ignore */ Omit<ButtonHTMLAttributes, 'children'>`. These members remain part of the component surface.

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `closedIcon` | `IconAdapter` | no | `undefined` | The glyph shown while closed, drawn at 20px; the `closedIcon` slot wins. Without both, `Plus`. |
| `openIcon` | `IconAdapter` | no | `undefined` | The glyph shown while open, drawn at 20px; the `openIcon` slot wins. Without both, `X`. |
| `variant` | `FabButtonVariant` | no | `primary` through the variants | The FabButton surface style. |
| `size` | `ControlSize` | no | `md` through the variants | The FabButton diameter. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `openIcon` | `openIcon?(): unknown;` | The glyph shown while the dial is open. Falls back to `openIcon`, then to an `X` icon. |
| `closedIcon` | `closedIcon?(): unknown;` | The glyph shown while the dial is closed. Falls back to `closedIcon`, then to a `Plus` icon. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
