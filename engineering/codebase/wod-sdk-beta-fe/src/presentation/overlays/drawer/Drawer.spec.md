# Drawer

Renders its slot and owns the open state of the drawer in it.

Source: [Drawer.vue](Drawer.vue).

Public import: `import { Drawer } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- The open state follows `useOpenState`: `open` / `update:open` when controlled, else seeded once by `defaultOpen`. A controlled root only requests a change.
- Renders no element of its own: attributes on it are dropped.
- `start` and `end` are logical: `start` is the left edge in left-to-right and the right one in right-to-left. The
  panel, its border and its slide mirror by CSS, from the `dir` around the portal, so set `dir` on the document.

## Props

| Prop                       | Type         | Required | Default | Meaning                                                               |
| -------------------------- | ------------ | -------- | ------- | --------------------------------------------------------------------- |
| `open`                     | `boolean`    | no       | —       | The open state, controlled.                                           |
| `defaultOpen`              | `boolean`    | no       | `false` | The initial open state when uncontrolled.                             |
| `canDismissOnOutsideClick` | `boolean`    | no       | `true`  | Closes on a click outside the panel.                                  |
| `canDismissOnEscape`       | `boolean`    | no       | `true`  | Closes on Escape.                                                     |
| `side`                     | `DrawerSide` | no       | `end`   | The edge the panel slides in from: `start`, `end`, `top` or `bottom`. |

## Emits

| Event         | Payload           | Meaning                                                    |
| ------------- | ----------------- | ---------------------------------------------------------- |
| `update:open` | `[open: boolean]` | Fires when the drawer opens or closes, for `v-model:open`. |

## Slots

| Slot      | Signature            | Meaning                                      |
| --------- | -------------------- | -------------------------------------------- |
| `default` | `default(): unknown` | The `DrawerTrigger` and the `DrawerContent`. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts), [DrawerSide.browser.test.ts](../../../../tests/unit/presentation/overlays/DrawerSide.browser.test.ts) (edge, border and slide in both directions). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
