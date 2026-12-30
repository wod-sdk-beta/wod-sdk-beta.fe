# ConfirmPopover

Renders its trigger and an anchored panel that asks to confirm or cancel one action.

Source: [ConfirmPopover.vue](ConfirmPopover.vue).

Public import: `import { ConfirmPopover } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- The default slot is the trigger: one element, merged through `PopoverTrigger as-child`.
- The open state follows `useOpenState`: `open` / `update:open` when controlled, else seeded once by `defaultOpen`. A controlled root only requests a change.
- `onConfirm` is a prop so the popover can await its result; `@confirm` binds it. A returned promise keeps the panel open
  until it settles: a busy confirm button, `aria-busy`, a disabled Cancel and no dismissal.
- The popover closes when `onConfirm` returns or resolves anything but a failed `Result`. A throw, a rejection or a
  failed `Result` keeps it open and usable, and emits `error` with the error or the `Result`'s failure.
- With no `error` listener, a throw or a rejection goes to `onErrorCaptured` and `app.config.errorHandler`; a failed
  `Result` is a returned value: it goes nowhere else, and a development build warns, naming the component.
- The action does not run again while the panel plays its exit, so a double press confirms once.
- `cancel` fires for every dismissal of an open popover — Cancel, Escape or an outside press — and never after a confirm.
- A result that settles after unmount is ignored; only a rejection nobody listens for still reaches the app.
- Attributes and `class` reach the panel; the panel is non-modal and named by the title, described by the description.
- Use `AlertModal` when the decision must block the page; this panel keeps the page usable.

## Props

| Prop           | Type            | Required | Default                | Meaning                                                                                     |
| -------------- | --------------- | -------- | ---------------------- | ------------------------------------------------------------------------------------------- |
| `open`         | `boolean`       | no       | —                      | The open state, controlled.                                                                 |
| `defaultOpen`  | `boolean`       | no       | `false`                | The initial open state when uncontrolled.                                                   |
| `title`        | `string`        | yes      | —                      | The question the popover asks; it names the panel.                                          |
| `description`  | `string`        | no       | —                      | The consequence under the title. The `description` slot is the rich override.               |
| `confirmLabel` | `string`        | no       | `"Confirm"`, localized | The confirm button text.                                                                    |
| `cancelLabel`  | `string`        | no       | `"Cancel"`, localized  | The cancel button text.                                                                     |
| `tone`         | `ColorTone`     | no       | `primary`              | The confirm button tone; `danger` marks a destructive action.                               |
| `placement`    | `Placement`     | no       | `top`                  | Where the panel sits against its trigger.                                                   |
| `offset`       | `number`        | no       | `8`                    | The distance between the trigger and the panel (px).                                        |
| `isDisabled`   | `boolean`       | no       | `false`                | Keeps the trigger from opening the popover.                                                 |
| `onConfirm`    | `() => unknown` | no       | —                      | Runs on confirm; a prop, since the popover awaits what it returns. `@confirm` binds it too. |

## Emits

| Event         | Payload            | Meaning                                                                                         |
| ------------- | ------------------ | ----------------------------------------------------------------------------------------------- |
| `update:open` | `[open: boolean]`  | Fires when the popover opens or closes, for `v-model:open`.                                     |
| `cancel`      | `[]`               | Fires when the reader dismisses without confirming: Cancel, Escape or an outside press.         |
| `error`       | `[error: unknown]` | Fires on a throw, a rejection or a failed `Result`; the popover stays open.                     |

## Slots

| Slot          | Signature                 | Meaning                                       |
| ------------- | ------------------------- | --------------------------------------------- |
| `default`     | `default(): unknown`      | The trigger, one element.                     |
| `description` | `description?(): unknown` | The rich override for the `description` prop. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts).
- Focused tests: [ConfirmPopover.dom.test.ts](../../../../tests/unit/presentation/overlays/ConfirmPopover.dom.test.ts) — naming, focus, cancel paths, sync and async confirm, a rejection with and without a listener, a failed `Result`, disabled, controlled and localized text.
- The shared confirm action: [UseConfirmAction.dom.test.ts](../../../../tests/unit/presentation/overlays/UseConfirmAction.dom.test.ts) — one run at a time, none once closed, the three failures, an unheard error, an outcome after unmount.

## Interaction guarantees

Opening moves focus to Cancel, the least destructive choice; closing returns focus to the trigger when the panel held it. Cancel precedes Confirm in DOM order.
