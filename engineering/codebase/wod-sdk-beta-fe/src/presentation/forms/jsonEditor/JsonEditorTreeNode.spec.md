# JsonEditorTreeNode

Renders one node of the tree: a collapsible object or array, or a value edited in place, with a copy-path button.

Source: [JsonEditorTreeNode.vue](JsonEditorTreeNode.vue).

Internal: not exported.

## Contract

- Rendered inside a `JsonEditorTreeView`; an object or an array renders one node per entry.
- The row is a `treeitem` with its level, its state and a name made of its key and value; Enter, Space or F2 opens its value or its branch. Its copy button is in the tab order only while the row is the tree's tab stop.
- A press on a value opens an input in its place with the keyboard in it. Enter and leaving commit once, Escape keeps the value; Enter and Escape return the keyboard to the row.
- A string with line breaks opens in a text box of several lines, where Shift+Enter adds one.
- An edited value keeps its type: a number takes a finite number that keeps its digits, a boolean `true` or `false`, and any other text is ignored. An unchanged value emits nothing.
- The copy button is named `JsonEditorTreeNode.copyPath` with the node's path, which for the whole document is the word `JsonEditorTreeNode.root`.

## Props

| Prop      | Type                       | Required | Default | Meaning                                                                     |
| --------- | -------------------------- | -------- | ------- | --------------------------------------------------------------------------- |
| `keyName` | `string \| number \| null` | yes      | —       | The key the node sits under; `null` at the root.                            |
| `value`   | `unknown`                  | yes      | —       | The node's value.                                                           |
| `path`    | `JsonPath`                 | yes      | —       | The node's address in the document.                                         |
| `depth`   | `number`                   | yes      | —       | The nesting depth: it indents the row, and the first two levels start open. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [TextEditors.dom.test.ts](../../../../tests/unit/presentation/forms/TextEditors.dom.test.ts).
