# KeyboardShortcutPicker

Renders a button that records the next shortcut pressed: Escape cancels, Backspace clears.

Source: [KeyboardShortcutPicker.vue](KeyboardShortcutPicker.vue).

Public import: `import { KeyboardShortcutPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is controlled through `v-model` or seeded once by its default. Only the reader's own edits emit.
- A press on the button starts recording; the next key that is not a modifier ends it. Escape and a press outside keep the shortcut, Backspace clears it. The shortcut it holds already emits nothing.
- While it records, the page's own shortcuts stay silent. The held key that started the recording is not recorded.
- A letter that Option turns into a glyph, or that a layout with no Latin letters prints, is recorded by its place on the keyboard: `Alt` with `˚` is `Alt`, `K`, and `л` is `K`.
- Inside a `Field` the button is named by the label and by what it shows: the shortcut, the placeholder or the wait for a key.
- The value lists key names, modifiers first: Meta, Control, Alt, Shift. The caps follow the reader's keyboard (`⌘` on Apple), after mount, so the server and the client render the same.
- With a `name` the form submits the keys joined by `+`.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included. Read-only keeps the value submitted. A lock ends a recording.
- A form reset asks for the first value again, once, through the outermost owner; a cancelled reset changes nothing.

## Props

| Prop           | Type                    | Required | Default                        | Meaning                                                                                       |
| -------------- | ----------------------- | -------- | ------------------------------ | --------------------------------------------------------------------------------------------- |
| `modelValue`   | `ReadonlyArray<string>` | no       | —                              | The shortcut's key names, controlled: `['Meta', 'Shift', 'K']`. The `v-model` binding target. |
| `defaultValue` | `ReadonlyArray<string>` | no       | —                              | The initial shortcut when uncontrolled. Default none.                                         |
| `placeholder`  | `string \| number`      | no       | `'Click to record'`, localized | The text with no shortcut recorded. Default `"Click to record"`, localized.                   |
| `recordLabel`  | `string \| number`      | no       | `'Press keys…'`, localized     | The text while the button listens. Default `"Press keys…"`, localized.                        |
| `isInvalid`    | `boolean`               | no       | —                              | The invalid state. Falls back to the surrounding field's `isInvalid`.                         |
| `isDisabled`   | `boolean`               | no       | —                              | The disabled state. Falls back to the surrounding field's `isDisabled`.                       |
| `isReadOnly`   | `boolean`               | no       | —                              | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`.       |
| `name`         | `string`                | no       | —                              | The name the form submits the shortcut under, its keys joined by `+`.                         |
| `id`           | `string`                | no       | —                              | The button's id. Default the surrounding field's.                                             |

## Emits

| Event               | Payload                         | Meaning                                                                 |
| ------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| `update:modelValue` | `[keys: ReadonlyArray<string>]` | Fires when the reader records or clears a shortcut. The `v-model` half. |

## Slots

| Slot          | Props | Meaning                                      |
| ------------- | ----- | -------------------------------------------- |
| `placeholder` | —     | Replaces the text with no shortcut recorded. |
| `recordLabel` | —     | Replaces the text while the button listens.  |

## Exposed handle

`{ el }`: the rendered `<button>`.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [KeyboardShortcutPicker.dom.test.ts](../../../../tests/unit/presentation/forms/KeyboardShortcutPicker.dom.test.ts), [ReadOnlyControls.browser.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyControls.browser.test.ts) (read-only look).
