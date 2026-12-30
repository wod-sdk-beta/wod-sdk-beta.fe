# SlotOutlet

Renders a slot an owner hands down as a prop, as `<slot>` would.

Source: [SlotOutlet.ts](SlotOutlet.ts). Internal: not exported.

## Contract

- The outlet is a component of its own: a re-render of the owner that leaves its props alone does not draw the slot again.
- Slot children would be drawn again on every such update, so a row of a grid or a table takes its owner's slot as a prop.
- The `fallback` renders while the slot is absent, and where it renders nothing.
- [DataTableRow](../../../presentation/display/dataTable/DataTable.spec.md) and [DataGridEditorRow](../../../presentation/forms/dataGridEditor/DataGridEditorRow.spec.md) draw their cells through it.
- [AnchoredPositioner](../Primitives.spec.md) draws its content through it, which a move of the floating element leaves alone.

## Verification

- [DataGridEditor.dom.test.ts](../../../../tests/unit/presentation/forms/DataGridEditor.dom.test.ts), [DataTableRender.dom.test.ts](../../../../tests/unit/presentation/display/DataTableRender.dom.test.ts).
- [AnchoredPositioner.browser.test.ts](../../../../tests/unit/foundation/primitives/AnchoredPositioner.browser.test.ts) counts the draws.
