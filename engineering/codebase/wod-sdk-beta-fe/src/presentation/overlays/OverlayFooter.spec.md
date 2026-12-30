# OverlayFooter

Renders the action row of a dialog panel: stacked on a phone, at the end of the row from `sm` up.

Source: [OverlayFooter.vue](OverlayFooter.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- A phone stacks the actions, the last one in the markup on top; from `sm` up they share a row at its end.
- The `start` slot holds the actions kept apart, such as a Delete beside Cancel and Save: at the start of the row from
  `sm` up, at the bottom of the phone's stack. Without the slot nothing is rendered for it.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                                                                     |
| --------- | -------------------- | --------------------------------------------------------------------------- |
| `default` | `default(): unknown` | The main actions.                                                           |
| `start`   | `start?(): unknown`  | The actions kept apart: at the start of the row, last in the phone's stack. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- This internal part is exercised through its owning family; no independent public render fixture is claimed.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
