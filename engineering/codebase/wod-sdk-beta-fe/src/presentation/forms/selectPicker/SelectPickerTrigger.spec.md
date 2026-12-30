# SelectPickerTrigger

Renders the button that opens the panel: the picked option's text, a chevron and the clear button.

Source: [SelectPickerTrigger.vue](SelectPickerTrigger.vue).

Public import: `import { SelectPickerTrigger } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `SelectPicker`, which gives it its id, state and defaults. The invalid look follows the root's `isInvalid`.
- Set its width with `width` or `isFullWidth`: `class` and attributes land on the button, while the box the clear button is placed against keeps its own width.
- It opens on a click, Enter, Space and the vertical arrows. Typing on the closed trigger picks the next option that starts with the text, as on a native select, whatever its accents and apostrophes. A caller's `@keydown` runs first, and preventing it stops both.
- The clear button gives the focus back to the trigger.
- Under a coarse pointer the trigger is at least 44px high and the 24px clear button takes the tap across an invisible 44px area; the `xs` step stays dense.
- `isSkeleton` masks the content and keeps the box, as a first load of the nearest `DataRegion` does.

## Props

| Prop          | Type               | Required | Default | Meaning                                                                                           |
| ------------- | ------------------ | -------- | ------- | ------------------------------------------------------------------------------------------------- |
| `size`        | `InputSize` | no       | `md`    | The trigger size.                                                                                 |
| `isFullWidth` | `boolean`          | no       | `true`  | Whether the trigger fills its container; `false` sizes it to its value.                           |
| `width`       | `SizeValue`        | no       | —       | The trigger width: a number is px, a string any CSS length. Wins over `isFullWidth`.              |
| `isSkeleton`  | `boolean`          | no       | —       | Draws the trigger as its own placeholder, inert; defaults to the nearest `DataRegion` first load. |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                                        |
| --------- | --------------------- | -------------------------------------------------------------- |
| `default` | `default?(): unknown` | The content before the chevron. Default a `SelectPickerValue`. |

## Exposed handle

`{ el }`: the rendered button.

## Verification

- [SelectPickerOptions.dom.test.ts](../../../../tests/unit/presentation/forms/SelectPickerOptions.dom.test.ts), [FormSkeletons.dom.test.ts](../../../../tests/unit/presentation/forms/FormSkeletons.dom.test.ts), [FormTouchTargets.browser.test.ts](../../../../tests/unit/presentation/forms/FormTouchTargets.browser.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
