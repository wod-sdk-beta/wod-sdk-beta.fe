# CodeEditor

Renders a source text with line numbers, whose Tab and Shift+Tab indent.

Source: [CodeEditor.vue](CodeEditor.vue).

Public import: `import { CodeEditor } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is controlled through `v-model` or seeded once by its default. Only the reader's own edits emit.
- Tab indents the selected lines and Shift+Tab outdents them; `canIndentOnTab=false` leaves both to the browser. An indent is one step of the browser's own undo; WebKit may take it with the typing just before it.
- The source reads left to right in every page. Line breaks of Windows are read, and an edit reports `\n`.
- Escape, then Tab or Shift+Tab, leaves the editor; another key than a modifier takes that back. The visible hint about it is part of the description, beside the field's own.
- Keys of an IME conversion neither indent nor report a value before the conversion ends.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included. Read-only keeps the value submitted.
- A form reset asks for the first value again, once, through the outermost owner; a cancelled reset changes nothing.

## Props

| Prop                | Type        | Required | Default                                                    | Meaning                                                                                 |
| ------------------- | ----------- | -------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `modelValue`        | `string`    | no       | —                                                          | The source text, controlled. The `v-model` binding target.                              |
| `defaultValue`      | `string`    | no       | —                                                          | The initial source text when uncontrolled.                                              |
| `language`          | `string`    | no       | —                                                          | The language of the source, set as `data-language`; the editor does not highlight yet.  |
| `tabSize`           | `number`    | no       | `2`                                                        | The spaces of one indent step. Default `2`.                                             |
| `isTabIndented`     | `boolean`   | no       | `false`                                                    | Whether an indent step is a tab character instead of `tabSize` spaces. Default `false`. |
| `canIndentOnTab`    | `boolean`   | no       | `true`                                                     | Whether Tab indents; Escape then Tab leaves the editor. Default `true`.                 |
| `keyboardExitLabel` | `string`    | no       | `'Press Escape, then Tab to leave the editor.'`, localized | The hint under the editor that says how to leave it. Default English, localized.        |
| `minHeight`         | `SizeValue` | no       | `'12rem'`                                                  | The editor's lowest height, as a CSS length. Default `12rem`.                           |
| `isInvalid`         | `boolean`   | no       | —                                                          | The invalid state. Falls back to the surrounding field's `isInvalid`.                   |
| `isDisabled`        | `boolean`   | no       | —                                                          | The disabled state. Falls back to the surrounding field's `isDisabled`.                 |
| `isReadOnly`        | `boolean`   | no       | —                                                          | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. |
| `isRequired`        | `boolean`   | no       | —                                                          | The required state. Falls back to the surrounding field's `isRequired`.                 |
| `id`                | `string`    | no       | —                                                          | The textarea's id. Default the surrounding field's.                                     |

## Emits

| Event               | Payload           | Meaning                                                     |
| ------------------- | ----------------- | ----------------------------------------------------------- |
| `update:modelValue` | `[value: string]` | Fires when the reader types or indents. The `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el }`: the rendered `<textarea>`.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [TextEditors.dom.test.ts](../../../../tests/unit/presentation/forms/TextEditors.dom.test.ts), [InputInteraction.dom.test.ts](../../../../tests/unit/presentation/forms/InputInteraction.dom.test.ts), [KeyboardExit.browser.test.ts](../../../../tests/unit/presentation/forms/KeyboardExit.browser.test.ts) (the way out), [Editors.browser.test.ts](../../../../tests/unit/presentation/forms/Editors.browser.test.ts) (undo).
