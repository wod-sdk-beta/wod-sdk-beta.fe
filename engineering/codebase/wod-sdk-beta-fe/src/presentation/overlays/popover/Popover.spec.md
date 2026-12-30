# Popover

Renders its slot and owns the open state of the popover in it.

Source: [Popover.vue](Popover.vue).

Public import: `import { Popover } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- The open state follows `useOpenState`: `open` / `update:open` when controlled, else seeded once by `defaultOpen`. A controlled root only requests a change.
- `isModal` traps and loops focus and makes the page behind inert; without it Tab leaves the panel.
- `placement` takes the SDK `Placement`; the panel flips when it has no room there.
- Renders no element of its own: attributes on it are dropped.

## Props

| Prop                       | Type        | Required | Default  | Meaning                                                      |
| -------------------------- | ----------- | -------- | -------- | ------------------------------------------------------------ |
| `open`                     | `boolean`   | no       | —        | The open state, controlled.                                  |
| `defaultOpen`              | `boolean`   | no       | `false`  | The initial open state when uncontrolled.                    |
| `canDismissOnOutsideClick` | `boolean`   | no       | `true`   | Closes on a click outside the panel.                         |
| `canDismissOnEscape`       | `boolean`   | no       | `true`   | Closes on Escape.                                            |
| `placement`                | `Placement` | no       | `bottom` | Where the panel sits against its trigger.                    |
| `offset`                   | `number`    | no       | `8`      | The distance between the trigger and the panel (px).         |
| `isModal`                  | `boolean`   | no       | `false`  | Traps focus in the panel and makes the page behind it inert. |

## Emits

| Event         | Payload           | Meaning                                                     |
| ------------- | ----------------- | ----------------------------------------------------------- |
| `update:open` | `[open: boolean]` | Fires when the popover opens or closes, for `v-model:open`. |

## Slots

| Slot      | Signature            | Meaning                                        |
| --------- | -------------------- | ---------------------------------------------- |
| `default` | `default(): unknown` | The `PopoverTrigger` and the `PopoverContent`. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [DisplayRequiredProps.dom.test.ts](../../../../tests/unit/presentation/display/DisplayRequiredProps.dom.test.ts), [KeyboardExit.browser.test.ts](../../../../tests/unit/presentation/forms/KeyboardExit.browser.test.ts), [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
