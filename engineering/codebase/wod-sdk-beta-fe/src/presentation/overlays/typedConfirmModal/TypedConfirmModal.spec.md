# TypedConfirmModal

Renders an alert dialog whose confirm button waits for the exact text and for the action it runs.

Source: [TypedConfirmModal.vue](TypedConfirmModal.vue).

Public import: `import { TypedConfirmModal } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- An `AlertModal` (`role="alertdialog"`, no outside-click dismissal) named by `title` and described by `description`.
- The body holds the default slot — facts, risks, a reason field — then a `TypedConfirmField` for `expected`, then an
  `Alert` (`role="alert"`) with `error` when set. Cancel precedes Confirm in the footer.
- Focus lands on the first control on open: the typed field, unless the default slot holds an earlier one.
- The open state follows `useOpenState`: `open` / `update:open` when controlled, else seeded once by `defaultOpen`. A controlled root only requests a change.
- The typed text clears each time the dialog opens and whenever `expected` changes.
- Confirm stays disabled until the typed text equals `expected`; Enter in the field confirms through the form.
- Without `expected` the dialog renders no typed field, and `onConfirm` receives an empty string; one call site serves
  a target that needs the typed ID and one that does not.
- `canConfirm` gates Confirm beside the typed match — keep it `false` while a required default-slot input is empty.
- The `confirmIcon` slot fills the confirm button's leading icon; the busy spinner replaces it while pending.
- `onConfirm(typed)` receives the typed text for the API's `confirm`; `@confirm` binds it.
- A returned promise keeps the dialog open until it settles: a busy confirm button, `aria-busy`, a read-only field
  that keeps focus, a disabled Cancel and no Escape dismissal.
- The dialog closes when `onConfirm` returns or resolves anything but a failed `Result`.
- A throw, a rejection or a failed `Result` keeps it open with the typed text and emits `error` with the error or the
  `Result`'s failure. Show the API's reason through `error`, e.g. `ApiFailureExtensions.reason(failure)`.
- With no `error` listener, a throw or a rejection goes to `onErrorCaptured` and `app.config.errorHandler`; a failed
  `Result` is a returned value: it goes nowhere else, and a development build warns, naming the component.
- The action does not run again while the panel plays its exit, so a double press confirms once.
- `cancel` fires for every dismissal of an open dialog — Cancel or Escape — and never after a confirm.
- A result that settles after unmount is ignored; only a rejection nobody listens for still reaches the app.
- Attributes and `class` reach `AlertModalContent`.
- Use `ConfirmPopover` when a plain confirm suffices; use `TypedConfirmField` directly inside a larger dialog or form.

## Props

| Prop           | Type                         | Required | Default                | Meaning                                                                                                        |
| -------------- | ---------------------------- | -------- | ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| `open`         | `boolean`                    | no       | —                      | The open state, controlled.                                                                                    |
| `defaultOpen`  | `boolean`                    | no       | `false`                | The initial open state when uncontrolled.                                                                      |
| `title`        | `string`                     | yes      | —                      | The question the dialog asks; it names the dialog.                                                             |
| `description`  | `string`                     | no       | —                      | The consequence under the title. The `description` slot is the rich override.                                  |
| `expected`     | `string`                     | no       | —                      | The exact text to type, such as the target's ID; without it the dialog has no field.                           |
| `canConfirm`   | `boolean`                    | no       | `true`                 | Whether the action may run, beside the typed match; `false` while a slotted input is empty.                    |
| `label`        | `string`                     | no       | `TypedConfirmField`'s  | The field's label template; `{expected}` marks the expected text.                                              |
| `helper`       | `string`                     | no       | —                      | The helper under the field.                                                                                    |
| `error`        | `string`                     | no       | —                      | The refusal shown under the field, such as the API's reason for the last failed confirm.                       |
| `confirmLabel` | `string`                     | no       | `"Confirm"`, localized | The confirm button text.                                                                                       |
| `cancelLabel`  | `string`                     | no       | `"Cancel"`, localized  | The cancel button text.                                                                                        |
| `tone`         | `ColorTone`                  | no       | `danger`               | The confirm button tone.                                                                                       |
| `onConfirm`    | `(typed: string) => unknown` | no       | —                      | Runs with the typed text on confirm; a prop, since the dialog awaits what it returns. `@confirm` binds it too. |

## Emits

| Event         | Payload            | Meaning                                                                                        |
| ------------- | ------------------ | ---------------------------------------------------------------------------------------------- |
| `update:open` | `[open: boolean]`  | Fires when the dialog opens or closes, for `v-model:open`.                                     |
| `cancel`      | `[]`               | Fires when the reader dismisses without confirming: Cancel or Escape.                          |
| `error`       | `[error: unknown]` | Fires on a throw, a rejection or a failed `Result`; the dialog stays open.                     |

## Slots

| Slot          | Signature                 | Meaning                                                          |
| ------------- | ------------------------- | ---------------------------------------------------------------- |
| `default`     | `default?(): unknown`     | What the reader weighs before confirming, above the typed field. |
| `description` | `description?(): unknown` | The rich override for the `description` prop.                    |
| `confirmIcon` | `confirmIcon?(): unknown` | The confirm button's leading icon.                               |

## Exposed handle

No explicit exposed handle.

```vue
<TypedConfirmModal
  v-model:open="open"
  :title="`Revoke ${key.name}?`"
  description="Integrations using it stop at once."
  :expected="key.name"
  :error="refusal"
  confirm-label="Revoke"
  @confirm="(confirm) => revoke({ id: key.id, confirm })"
  @error="(failure) => (refusal = ApiFailureExtensions.reason(failure))"
/>
```

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts).
- Focused tests: [TypedConfirmModal.dom.test.ts](../../../../tests/unit/presentation/overlays/TypedConfirmModal.dom.test.ts)
  — naming, initial focus, exact matching, Enter, sync and async confirm, busy state, a rejection with and without a
  listener, a failed `Result`, the `error` prop, cancel paths, clearing on reopen and on a new target, localized text.
- The shared confirm action: [UseConfirmAction.dom.test.ts](../../../../tests/unit/presentation/overlays/UseConfirmAction.dom.test.ts) — one run at a time, none once closed, the three failures, an unheard error, an outcome after unmount.
- Real-browser flow: [TypedConfirmModal.browser.test.ts](../../../../tests/unit/presentation/overlays/TypedConfirmModal.browser.test.ts)
  — keyboard typing, Enter, focus return to the trigger, the mismatch after Tab and the code face.
