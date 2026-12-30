# CommentThreadGroup

Renders the root list of a comment thread; replies nest as lists through each item's `replies` slot.

Source: [CommentThreadGroup.vue](CommentThreadGroup.vue).

Public import: `import { CommentThreadGroup } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The root is a `list` named "Comments" (`CommentThreadGroup.comments`); each comment is a `listitem`. It is no
  `tree`: comments hold buttons and links, and no arrow-key navigation is offered.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The `CommentThreadGroupItem` rows. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
