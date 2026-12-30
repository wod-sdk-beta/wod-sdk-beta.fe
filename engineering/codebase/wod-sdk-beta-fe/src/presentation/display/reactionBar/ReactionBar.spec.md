# ReactionBar

Renders a row of reaction pills with an optional trailing add-reaction button.

Source: [ReactionBar.vue](ReactionBar.vue).

Public import: `import { ReactionBar } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The add button renders while `showAddButton` holds and `@add` is bound, `.once` included.
- Each pill is a toggle: `aria-pressed` tells whether the viewer reacted (`isReactedByMe`).

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `reactions` | `ReadonlyArray<Reaction>` | yes | `() => []` | The reactions, one pill each: `key`, `emoji`, `count`, `isReactedByMe?`, `users?`. |
| `showAddButton` | `boolean` | no | `true` | The trailing "add reaction" button's visibility. Default true. |
| `isCompact` | `boolean` | no | `false` | Draws the emoji without the counts. |
| `showEmpty` | `boolean` | no | `false` | Shows the pills nobody has used, at a zero count. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `react` | `react: [key: string];` | Fires when the reader toggles a reaction pill, with that pill's key. |
| `add` | `add: [];` | Fires when the trailing "add" button is activated (opens a picker). |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `emoji` | `emoji(props: { reaction: Reaction; index: number }): unknown;` | The pill glyph override, per reaction. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused tests: [Conversation.dom.test.ts](../../../../tests/unit/presentation/display/Conversation.dom.test.ts).
- Focused test references: [DisplayRequiredProps.dom.test.ts](../../../../tests/unit/presentation/display/DisplayRequiredProps.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
