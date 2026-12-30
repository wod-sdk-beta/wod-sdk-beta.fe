# TreeViewerGroupContent

Renders the animating inner element of a `TreeViewerGroup`, growing its height as the branch expands.

Source: [TreeViewerGroupContent.vue](TreeViewerGroupContent.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- While the branch collapses the pane is inert and `aria-hidden`, so its rows leave the Tab order and the
  accessibility tree at once.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `level` | `number` | yes | — | The nesting depth published to the rows inside. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The nested `TreeViewerGroup` and `TreeViewerItem` children. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- This internal part is exercised through its owning family; no independent public render fixture is claimed.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
