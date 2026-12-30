# JsonEditorTextView

Renders the document as text that is read back when the reader leaves it; Escape drops the edit.

Source: [JsonEditorTextView.vue](JsonEditorTextView.vue).

Internal: not exported.

## Contract

- Rendered inside a `JsonEditor`, which provides its context.
- The text is read back when the reader leaves it, and only if it changed. A document the owner declines puts the old text back.
- A text that is no JSON, or holds a number that would lose digits, marks the box invalid and explains itself in an alert that also describes the box. Escape drops the edit, and stays with the box only while there is one.
- A hidden view keeps its unfinished text, until the document changes.
- Keys of an input method in progress are ignored, Safari's confirming key included (`KeyExtensions.isComposing`).

## Props

| Prop     | Type      | Required | Default | Meaning                         |
| -------- | --------- | -------- | ------- | ------------------------------- |
| `value`  | `unknown` | yes      | —       | The document.                   |
| `indent` | `number`  | yes      | —       | The spaces of one indent level. |

## Emits

| Event    | Payload            | Meaning                                                         |
| -------- | ------------------ | --------------------------------------------------------------- |
| `commit` | `[value: unknown]` | Fires when the reader leaves an edited text that is valid JSON. |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [TextEditors.dom.test.ts](../../../../tests/unit/presentation/forms/TextEditors.dom.test.ts).
