# TourPopover

Renders a multi-step tour — a click-through spotlight of four scrim panels around each step's target, plus a step panel. It styles itself; there is no stylesheet to import.

Source: [TourPopover.vue](TourPopover.vue), with [TourPopoverSpotlight.vue](TourPopoverSpotlight.vue), [UseTourTarget.ts](UseTourTarget.ts) (measuring, focus, task clicks) and [UseTourPosition.ts](UseTourPosition.ts).

Public import: `import { TourPopover } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- The committed state uses the shared controlled-state helpers (`useOpenState` for `open`): supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Attributes and `class` reach the panel.

## Behavior

- Scroll and resize only re-measure the spotlight; the target scrolls into view and takes focus once per step.
- A target that never resolves (12 frames), or is removed after the step settled, shows the panel centred with no spotlight; an `isCompletedByTargetClick` task then no longer blocks Next. A later scroll or resize picks the target up again.
- A step with `isCompletedByTargetClick` holds Next until a click lands inside its target, then emits `task-complete` and focuses Next.
- The panel sits beside the target on the step's `side`, flips vertically where it does not fit and stays 12 px inside the viewport, over the target when the target leaves no room.
- The panel pops out on close and the portal leaves with it; the scrim clears at once. A closing panel takes no press, so Done and Skip report once.
- A parent re-render that hands over an equal fresh `steps` array does not scroll or move focus again: the step is keyed on its index.
- The panel is a `DismissableLayer`: Escape reaches the tour only while it is the top layer, then closes it and emits `skip`.
- Scrim and spotlight sit on `z-overlay`, the panel on `z-popover`: a dialog opened after the tour covers the panel.
- Skip, Back and Next are the kit's `Button` at the panel's size.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                    | Touch change                                                                                                                 | Kind  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----- |
| skip and secondary buttons | none: their `:hover` colours apply only under `(hover: hover)` and pair with a pressed state, so a tap leaves no stuck hover | state |

## Props

| Prop                 | Type                             | Required | Default                                           | Meaning                                                              |
| -------------------- | -------------------------------- | -------- | ------------------------------------------------- | -------------------------------------------------------------------- |
| `open`               | `boolean`                        | no       | `undefined`                                       | The open state, controlled.                                          |
| `defaultOpen`        | `boolean`                        | no       | `false`                                           | The initial open state when uncontrolled.                            |
| `steps`              | `ReadonlyArray<TourPopoverStep>` | yes      | `() => []`                                        | The steps, in the order they are walked.                             |
| `currentStep`        | `number`                         | no       | —                                                 | The index of the shown step, controlled.                             |
| `defaultCurrentStep` | `number`                         | no       | `0`                                               | The first step when uncontrolled.                                    |
| `padding`            | `number`                         | no       | `8`                                               | The space left clear around a spotlighted target (px).               |
| `nextLabel`          | `string`                         | no       | `"Next"`, localized                               | The Next button text.                                                |
| `doneLabel`          | `string`                         | no       | `"Done"`, localized                               | The last step's finish button text.                                  |
| `skipLabel`          | `string`                         | no       | `"Skip"`, localized                               | The Skip button text.                                                |
| `prevLabel`          | `string`                         | no       | `"Back"`, localized                               | The Back button text.                                                |
| `stepLabel`          | `string`                         | no       | `"Step {current} of {total}: {title}"`, localized | The step announcement; `{current}`, `{total}` and `{title}` fill in. |

## Emits

| Event                | Signature                                | Meaning                                                                      |
| -------------------- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| `update:open`        | `'update:open': [open: boolean];`        | Fires when the tour opens or closes — a close follows Done, Skip, or Escape. |
| `update:currentStep` | `'update:currentStep': [index: number];` | Fires when the reader moves to a different step.                             |
| `complete`           | `complete: [];`                          | Fires when the reader presses Done on the last step.                         |
| `skip`               | `skip: [];`                              | Fires when the reader abandons the tour — the Skip button, or Escape.        |
| `task-complete`      | `'task-complete': [index: number];`      | Fires after the click a step waits for lands inside its target.              |

## Step

| Field                      | Type                                 | Meaning                                                     |
| -------------------------- | ------------------------------------ | ----------------------------------------------------------- |
| `target`                   | `string \| Ref<HTMLElement \| null>` | A CSS selector, or a ref holding the element to spotlight.  |
| `title`                    | `string`                             | The heading; also names the step in the announcement.       |
| `description`              | `string`                             | The plain body text.                                        |
| `side`                     | `Side`                               | The side of the target the panel sits on. Default `bottom`. |
| `isCompletedByTargetClick` | `boolean`                            | Holds Next until a click inside the target.                 |
| `taskHint`                 | `string`                             | The instruction shown while the task is incomplete.         |

## Slots

| Slot          | Signature                                       | Meaning                                                                                                       |
| ------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `description` | `description?(props: { step, index }): unknown` | Rich step content in place of the `description` text; the panel is described by it. The text is the fallback. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused tests: [TourPopover.dom.test.ts](../../../../tests/unit/presentation/overlays/TourPopover.dom.test.ts) and, in a real browser, [TourPopover.browser.test.ts](../../../../tests/unit/presentation/overlays/TourPopover.browser.test.ts).
- Focused test references: [DisplayRequiredProps.dom.test.ts](../../../../tests/unit/presentation/display/DisplayRequiredProps.dom.test.ts), [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
