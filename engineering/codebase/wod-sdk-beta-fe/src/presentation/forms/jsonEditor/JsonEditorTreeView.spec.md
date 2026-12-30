# JsonEditorTreeView

Renders the document as a tree with one tab stop, which carries the editor's id and name.

Source: [JsonEditorTreeView.vue](JsonEditorTreeView.vue).

Internal: not exported.

## Contract

- Rendered inside a `JsonEditor`, which provides its context and the name of the `tree`.
- One row is the tab stop. Arrow Up and Down, Home and End walk the shown rows; Arrow Right opens a branch or enters it, Arrow Left closes it or goes to its parent. The rows read left to right in every page, so the two keep their sides.
- A row that leaves with its value hands the tab stop to the root.

## Props

| Prop    | Type      | Required | Default | Meaning       |
| ------- | --------- | -------- | ------- | ------------- |
| `value` | `unknown` | yes      | —       | The document. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [TextEditors.dom.test.ts](../../../../tests/unit/presentation/forms/TextEditors.dom.test.ts).
