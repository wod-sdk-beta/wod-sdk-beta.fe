# TourPopover

Renders a multi-step tour — a click-through spotlight of four scrim panels around each step's target, plus a step tooltip. It styles itself; there is no stylesheet to import.

Source: [TourPopover.vue](TourPopover.vue).

Public import: `import { TourPopover } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Behavior

- Scroll and resize only re-measure the spotlight; the target scrolls into view and takes focus once per step.
- A target that never resolves (12 frames), or is removed after the step settled, shows the panel centred with no spotlight; a `completeOn` task then no longer blocks Next. A later scroll or resize picks the target up again.
- A parent re-render that hands over an equal fresh `steps` array does not scroll or move focus again: the step is keyed on its index.
- The panel is a `DismissableLayer`: Escape reaches the tour only while it is the top layer, then closes it and emits `skip`.
- Scrim and spotlight sit on `z-overlay`, the panel on `z-popover`.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                    | Touch change                                                                                                                 | Kind  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----- |
| skip and secondary buttons | none: their `:hover` colours apply only under `(hover: hover)` and pair with a pressed state, so a tap leaves no stuck hover | state |

## Props

| Prop                 | Type                             | Required | Default                                           | Meaning                                                              |
| -------------------- | -------------------------------- | -------- | ------------------------------------------------- | -------------------------------------------------------------------- |
| `open`               | `boolean`                        | no       | `undefined`                                       | Declared by the source contract.                                     |
| `defaultOpen`        | `boolean`                        | no       | `false`                                           | Declared by the source contract.                                     |
| `steps`              | `ReadonlyArray<TourPopoverStep>` | yes      | `() => []`                                        | Declared by the source contract.                                     |
| `currentStep`        | `number`                         | no       | —                                                 | Declared by the source contract.                                     |
| `defaultCurrentStep` | `number`                         | no       | `0`                                               | Declared by the source contract.                                     |
| `padding`            | `number`                         | no       | `8`                                               | Declared by the source contract.                                     |
| `nextLabel`          | `string`                         | no       | `"Next"`, localized                               | The Next button text.                                                |
| `doneLabel`          | `string`                         | no       | `"Done"`, localized                               | The last step's finish button text.                                  |
| `skipLabel`          | `string`                         | no       | `"Skip"`, localized                               | The Skip button text.                                                |
| `backLabel`          | `string`                         | no       | `"Back"`, localized                               | The Back button text.                                                |
| `stepLabel`          | `string`                         | no       | `"Step {current} of {total}: {title}"`, localized | The step announcement; `{current}`, `{total}` and `{title}` fill in. |

## Emits

| Event                | Signature                                | Meaning                                                                      |
| -------------------- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| `update:open`        | `'update:open': [open: boolean];`        | Fires when the tour opens or closes — a close follows Done, Skip, or Escape. |
| `update:currentStep` | `'update:currentStep': [index: number];` | Fires when the reader moves to a different step.                             |
| `complete`           | `complete: [];`                          | Fires when the reader presses Done on the last step.                         |
| `skip`               | `skip: [];`                              | Fires when the reader abandons the tour — the Skip button, or Escape.        |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [DisplayRequiredProps.dom.test.ts](../../../../tests/unit/presentation/display/DisplayRequiredProps.dom.test.ts), [Feedback.contract.dom.test.ts](../../../../tests/unit/presentation/feedback/Feedback.contract.dom.test.ts), [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
