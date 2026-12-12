# ListGroupItem

Renders a `ListGroup` row with an optional check marker, leading / trailing adornments and a second line — or, with
a bound `@select`, a selectable row that marks the current one.

Source: [ListGroupItem.vue](ListGroupItem.vue).

Public import: `import { ListGroupItem } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Mount within the owner supplying `useListContext`; a compound part is not an independent root.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- `description` adds a quieter second line under the content; an empty string keeps the line, so a placeholder row
  draws two bars.
- With a bound `@select` the row's content sits in a full-width `button type="button"`; a click selects it,
  except on a placeholder row. The item keeps attributes and `class`.
- `isSelected` marks the current row with `aria-current="true"` — on the button of a selectable row, else on the item
  — and the brand's soft fill; `ListDetailLayout` returns focus to that row.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `hasCheckMarker` | `boolean` | no | `undefined` | The check-marker override. Omitted, it follows the parent `ListGroup`'s `marker` — a check appears under `marker="check"` and nowhere else. Set it explicitly to force the marker on or off for one row. |
| `description` | `string` | no | `undefined` | The quieter second line under the content. |
| `isSelected` | `boolean` | no | `false` | Marks the current row: `aria-current` and the soft brand fill. |

Inside a skeleton `ListGroup` or a `DataRegion` first load, the row keeps its box and padding: plain text turns into
bars, an empty row draws a default bar, components in it draw their own shapes, and the check marker keeps its space
but hides.

## Emits

| Event | Payload | Meaning |
| --- | --- | --- |
| `select` | none | Fires when the row is selected; a bound `@select` makes the row a button. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `leading` | `leading?(): unknown;` | The leading slot — icon, avatar, marker. the legacy `leading` node prop. |
| `trailing` | `trailing?(): unknown;` | The trailing slot — badge, chevron, status. the legacy `trailing` node prop. |
| `default` | `default(): unknown;` | The row content — the default slot. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [ListGroupItem.dom.test.ts](../../../../tests/unit/presentation/display/ListGroupItem.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
