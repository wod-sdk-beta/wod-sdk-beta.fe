# TreeViewerNodeRow

Renders one tree row — chevron, label, and the `treeitem` ARIA state of a branch or a leaf.

Source: [TreeViewerNodeRow.vue](TreeViewerNodeRow.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Mount within the owner supplying `useRovingFocusItem`; a compound part is not an independent root.
- Undeclared attributes follow Vue fallthrough to the rendered root when the component has a single element root.
- Handles only the keys pressed on the row itself; a control inside the label keeps its own.
- The inline arrows, the indent and the chevron mirror in right-to-left.
- The selected leaf is the Tab stop of the tree.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `level` | `number` | yes | — | The 1-based nesting depth. |
| `isSelected` | `boolean` | yes | — | The selected state. |
| `isExpanded` | `boolean` | no | `undefined` | The expanded state — only meaningful when `hasChildren`. |
| `hasChildren` | `boolean` | yes | — | Whether the row owns a child group. |
| `isDisabled` | `boolean` | yes | — | The disabled state. |

## Emits

| Event | Payload | Meaning |
| --- | --- | --- |
| `activate` | none | Fires when the row is activated by click, Enter, Space or an arrow: toggles a branch or selects a leaf. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The row label. |

## Exposed handle

No explicit exposed handle.

## Verification

- This internal part is exercised through its owning family; no independent public render fixture is claimed.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
