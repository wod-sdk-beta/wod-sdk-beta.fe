# OverlayBody

Renders the main content region of a Modal / Drawer panel.

Source: [OverlayBody.vue](OverlayBody.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Inside a height-capped overlay panel the body takes the remaining height and scrolls; its inline padding keeps focus rings inside the clip.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                     |
| --------- | -------------------- | --------------------------- |
| `default` | `default(): unknown` | See the declared signature. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- This internal part is exercised through its owning family; no independent public render fixture is claimed.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
