# AvatarGroup

Renders a stack of overlapping `Avatar` children, with a "+N more" pill once they exceed `maxVisible`.

Source: [AvatarGroup.vue](AvatarGroup.vue).

Public import: `import { AvatarGroup } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- A `maxVisible` that is not finite draws every avatar; others round, at least 0, which leaves only the "+N" tile.
- The "+N" tile overlaps the avatar before it; alone, it sits at the start edge of the group.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `maxVisible` | `number` | no | `undefined` | The most avatars to draw; the rest are counted in a "+N" tile. |
| `size` | `AvatarSize` | no | `AvatarSize.Md` | The size of every avatar. |
| `overlap` | `SizeValue` | no | `'0.5rem'` | How far each avatar covers the one before it, as an inline-start margin: pixels or a CSS length. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The `Avatar` children. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused tests: [Conversation.dom.test.ts](../../../../tests/unit/presentation/display/Conversation.dom.test.ts), [TextAvatarsSlides.dom.test.ts](../../../../tests/unit/presentation/display/TextAvatarsSlides.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
