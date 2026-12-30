# NodeEditor

Renders a pannable, wheel-zoomable node graph whose nodes move by drag, arrow key or button.

Source: [NodeEditor.vue](NodeEditor.vue).

Public import: `import { NodeEditor } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The caller owns `nodes`: a drag, an arrow key and a movement button all emit `update:nodes` with a new full array, and never change the caller's.
- Disabled or read-only, by its own prop or the surrounding `Field`, no node moves by any path, and a drag in progress ends. The view still pans and zooms.
- The arrow keys and the four movement buttons move to the side they point at in every page: a graph has a left and a right, whatever the page reads.
- One pointer drags at a time; a second finger is ignored, and a drag ends when the browser takes its pointer away. A wheel that scrolls sideways zooms nothing.
- Read-only keeps nodes focusable and edges pressable, and describes the state as "Read only". Disabled takes nodes and edges out of the tab order and emits no `edge-click`.
- An edge is a button named by its label, else its id. An edge that names a missing node is not drawn.
- Inside a `Field` the root is the group its label names; controls rendered in the `node` slot take the locks and nothing else of the field.
- The words of the built-in controls follow the locale (`NodeEditor.left` and so on); `labels` overrides them one by one, and one left `undefined` keeps the locale's.
- `NodeGraphExtensions` holds the geometry: edge curves, zoom around a point, fit.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                        | Touch change                                                                                     | Kind      |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | --------- |
| node `<select>` in the toolbar | inherited text → 16px (`pointer-coarse:text-base`), so iOS never zooms the page into it on focus | text size |

## Props

| Prop         | Type                            | Required | Default      | Meaning                                                                                                      |
| ------------ | ------------------------------- | -------- | ------------ | ------------------------------------------------------------------------------------------------------------ |
| `nodes`      | `ReadonlyArray<NodeEditorNode>` | yes      | —            | The nodes, owned by the caller.                                                                              |
| `edges`      | `ReadonlyArray<NodeEditorEdge>` | no       | `[]`         | The connections.                                                                                             |
| `nodeWidth`  | `number`                        | no       | `160`        | The node box width in px.                                                                                    |
| `nodeHeight` | `number`                        | no       | `60`         | The node box height in px.                                                                                   |
| `minZoom`    | `number`                        | no       | `0.25`       | The lower zoom bound.                                                                                        |
| `maxZoom`    | `number`                        | no       | `2`          | The upper zoom bound.                                                                                        |
| `labels`     | `Partial<NodeEditorLabels>`     | no       | the locale's | The words of the built-in controls: `selectNode`, `left`, `right`, `up`, `down`, `zoomIn`, `zoomOut`, `fit`. |
| `isDisabled` | `boolean`                       | no       | the field's  | Blocks every edit and edge press.                                                                            |
| `isReadOnly` | `boolean`                       | no       | the field's  | Blocks every edit.                                                                                           |
| `id`         | `string`                        | no       | the field's  | The root's id.                                                                                               |

## Emits

| Event          | Payload                         | Meaning                                   |
| -------------- | ------------------------------- | ----------------------------------------- |
| `update:nodes` | `ReadonlyArray<NodeEditorNode>` | Requests the full node list after a move. |
| `edge-click`   | `NodeEditorEdge`                | Fires when the reader presses an edge.    |

## Slots

| Slot   | Props                      | Meaning                                                                     |
| ------ | -------------------------- | --------------------------------------------------------------------------- |
| `node` | `{ node: NodeEditorNode }` | Replaces a node's box. Falls back to the default card with its label or id. |

## Exposed handle

`{ el }`: the root `<div>`, or `null` while unmounted.

## Verification

- [NodeEditor.dom.test.ts](../../../../tests/unit/presentation/forms/NodeEditor.dom.test.ts) (locks, pointers, reading direction), [NodeGraphExtensions.dom.test.ts](../../../../tests/unit/presentation/forms/NodeGraphExtensions.dom.test.ts), [EditingBehavior.dom.test.ts](../../../../tests/unit/presentation/forms/EditingBehavior.dom.test.ts) (moves).
