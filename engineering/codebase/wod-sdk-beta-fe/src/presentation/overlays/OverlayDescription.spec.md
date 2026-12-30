# OverlayDescription

Renders the text that describes the enclosing dialog.

Source: [OverlayDescription.vue](OverlayDescription.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Mount within the owner supplying `useOverlayChromeContext`; a compound part is not an independent root.
- Its id describes the panel. A caller's own `id` replaces it and the panel follows.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning               |
| --------- | -------------------- | --------------------- |
| `default` | `default(): unknown` | The description text. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- This internal part is exercised through its owning family; no independent public render fixture is claimed.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
