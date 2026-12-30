# JsonEditor

Renders a JSON document as a tree edited in place or as text, switched by the reader.

Source: [JsonEditor.vue](JsonEditor.vue).

Public import: `import { JsonEditor } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is controlled through `v-model` or seeded once by its default. Only the reader's own edits emit.
- The view switch is a group of toggle buttons, usable while the editor is locked, since another view changes no value.
- `null` is a document: only an absent value stands for an uncontrolled editor, and an absent default for `{}`.
- A number JavaScript cannot hold exactly is refused in both views, since the document would come back with other digits.
- With a `name` the form submits the document as one line of JSON in both views.
- A switch of the view keeps the open branches and an unfinished text.
- The document is never changed in place: an edit emits a new one, which shares what did not change.
- The caller's `aria-label` and the field's label name the view on show, the tree or the text box.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included. Read-only keeps the value submitted.
- A form reset asks for the first value again, once, through the outermost owner; a cancelled reset changes nothing.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                   | Touch change                                                                           | Kind   |
| ------------------------- | -------------------------------------------------------------------------------------- | ------ |
| a node's copy-path button | shown at rest under `(hover: none)`; with a mouse it shows on hover and keyboard focus | reveal |

## Props

| Prop           | Type             | Required | Default   | Meaning                                                                                    |
| -------------- | ---------------- | -------- | --------- | ------------------------------------------------------------------------------------------ |
| `modelValue`   | `unknown`        | no       | —         | The document, controlled. The `v-model` binding target.                                    |
| `defaultValue` | `unknown`        | no       | —         | The initial document when uncontrolled. Default `{}`.                                      |
| `mode`         | `JsonEditorMode` | no       | —         | The view on show, controlled. The `v-model:mode` binding target.                           |
| `defaultMode`  | `JsonEditorMode` | no       | —         | The initial view when uncontrolled. Default `tree`.                                        |
| `indent`       | `number`         | no       | `2`       | The spaces of one indent level in the text view. Default `2`.                              |
| `minHeight`    | `SizeValue`      | no       | `'14rem'` | The editor's lowest height, as a CSS length. Default `14rem`.                              |
| `isInvalid`    | `boolean`        | no       | —         | The invalid state. Falls back to the surrounding field's `isInvalid`.                      |
| `isDisabled`   | `boolean`        | no       | —         | The disabled state. Falls back to the surrounding field's `isDisabled`.                    |
| `isReadOnly`   | `boolean`        | no       | —         | Keeps the document but blocks changes. Falls back to the surrounding field's `isReadOnly`. |
| `name`         | `string`         | no       | —         | The name the form submits the document's text under, in both views.                        |

## Emits

| Event               | Payload                  | Meaning                                                              |
| ------------------- | ------------------------ | -------------------------------------------------------------------- |
| `update:modelValue` | `[value: unknown]`       | Fires when the reader changes the document. The `v-model` half.      |
| `update:mode`       | `[mode: JsonEditorMode]` | Fires when the reader picks the other view. The `v-model:mode` half. |

## Slots

None declared.

## Parts

[JsonEditorTreeView](JsonEditorTreeView.spec.md) with a [JsonEditorTreeNode](JsonEditorTreeNode.spec.md) per value, and [JsonEditorTextView](JsonEditorTextView.spec.md). `JsonEditorExtensions` holds the paths, the types and the parsing, and `JsonNumberExtensions` finds the numbers that would lose digits.

## Exposed handle

`{ el }`: the rendered root.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [TextEditors.dom.test.ts](../../../../tests/unit/presentation/forms/TextEditors.dom.test.ts), [JsonNumberExtensions.dom.test.ts](../../../../tests/unit/presentation/forms/JsonNumberExtensions.dom.test.ts).
