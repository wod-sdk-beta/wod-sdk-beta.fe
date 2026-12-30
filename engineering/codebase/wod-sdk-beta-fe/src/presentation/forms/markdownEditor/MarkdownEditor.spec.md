# MarkdownEditor

Renders a Markdown source with a formatting toolbar and a safe live preview, side by side or one at a time.

Source: [MarkdownEditor.vue](MarkdownEditor.vue).

Public import: `import { MarkdownEditor } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is controlled through `v-model` or seeded once by its default. Only the reader's own edits emit.
- The view switch is a group of toggle buttons, usable while the editor is locked, since another view changes no value.
- The toolbar edits the selected text and keeps it selected, as one step of the browser's own undo (WebKit may take it with the typing just before it). It is one tab stop, walked by the arrows, and disabled in the preview view, where there is no text to edit.
- With a `name` the form submits the source in every view.
- The built-in preview escapes raw HTML and keeps link and image addresses to the schemes `UrlExtensions` allows. `showImages=false` renders an image as its alternative text.
- The `preview` slot replaces the renderer; its caller owns the trust in what it renders. The preview is no live region, so typing is not read back.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included. Read-only keeps the value submitted.
- A form reset asks for the first value again, once, through the outermost owner; a cancelled reset changes nothing.

## Props

| Prop           | Type                 | Required | Default   | Meaning                                                                                                    |
| -------------- | -------------------- | -------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `string`             | no       | —         | The Markdown source, controlled. The `v-model` binding target.                                             |
| `defaultValue` | `string`             | no       | —         | The initial source when uncontrolled.                                                                      |
| `view`         | `MarkdownEditorView` | no       | —         | The panes on show, controlled. The `v-model:view` binding target.                                          |
| `defaultView`  | `MarkdownEditorView` | no       | —         | The initial panes when uncontrolled. Default `split`.                                                      |
| `showImages`   | `boolean`            | no       | `true`    | Whether the built-in preview renders images; without them it shows their alternative text. Default `true`. |
| `minHeight`    | `SizeValue`          | no       | `'18rem'` | The editor's lowest height, as a CSS length. Default `18rem`.                                              |
| `isInvalid`    | `boolean`            | no       | —         | The invalid state. Falls back to the surrounding field's `isInvalid`.                                      |
| `isDisabled`   | `boolean`            | no       | —         | The disabled state. Falls back to the surrounding field's `isDisabled`.                                    |
| `isReadOnly`   | `boolean`            | no       | —         | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`.                    |
| `isRequired`   | `boolean`            | no       | —         | The required state. Falls back to the surrounding field's `isRequired`.                                    |
| `name`         | `string`             | no       | —         | The name the form submits the source under, in every view.                                                 |
| `id`           | `string`             | no       | —         | The textarea's id. Default the surrounding field's.                                                        |

## Emits

| Event               | Payload                      | Meaning                                                                                    |
| ------------------- | ---------------------------- | ------------------------------------------------------------------------------------------ |
| `update:modelValue` | `[value: string]`            | Fires when the reader edits the source, by typing or from the toolbar. The `v-model` half. |
| `update:view`       | `[view: MarkdownEditorView]` | Fires when the reader picks other panes. The `v-model:view` half.                          |

## Slots

| Slot      | Props                  | Meaning                                                                           |
| --------- | ---------------------- | --------------------------------------------------------------------------------- |
| `preview` | `{ markdown: string }` | Replaces the preview. The caller renders the Markdown and answers for its safety. |

## Exposed handle

`{ el }`: the rendered `<textarea>`, or `null` in the preview view.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [TextEditors.dom.test.ts](../../../../tests/unit/presentation/forms/TextEditors.dom.test.ts), [PreviewTrust.dom.test.ts](../../../../tests/unit/presentation/forms/PreviewTrust.dom.test.ts) (escaping and addresses), [Editors.browser.test.ts](../../../../tests/unit/presentation/forms/Editors.browser.test.ts) (undo).
