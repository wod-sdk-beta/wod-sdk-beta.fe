# CommentThreadGroupItem

Renders one comment: avatar and collapse rail, header line, body, actions, and nested replies.

Source: [CommentThreadGroupItem.vue](CommentThreadGroupItem.vue).

Public import: `import { CommentThreadGroupItem } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The root is a `listitem`; its replies are a nested `list`. The rail button and the text button under the replies
  carry `aria-expanded` and `aria-controls` for that list. Folded replies stay mounted, hidden.
- The `replies` slot is called once for each render.
- Message keys: `CommentThreadGroupItem.expandReplies`, `.collapseReplies`, `.showReply`, `.showReplies`,
  `.showRepliesFew`, `.collapse`.
- The reply count is formatted by the active locale, and `.showReply`, `.showReplies` or `.showRepliesFew` picked by
  its [plural form](../../../foundation/i18n/Languages.spec.md).

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `author` | `string \| number` | yes | — | The author name. Rich content → the `author` slot. |
| `timestamp` | `string \| number` | no | `undefined` | The timestamp / metadata. Rich content → the `timestamp` slot. |
| `defaultCollapsed` | `boolean` | no | `false` | The initial collapsed state for replies. |
| `isHighlighted` | `boolean` | no | `undefined` | The highlighted state — marks as the OP / highlighted comment. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `avatar` | `avatar?(): unknown` | The avatar or author photo. |
| `author` | `author?(): unknown` | The rich override for the `author` prop. |
| `badge` | `badge?(): unknown` | The pill after the author, such as "OP". |
| `timestamp` | `timestamp?(): unknown` | The rich override for the `timestamp` prop. |
| `default` | `default(): unknown` | The comment body. |
| `actions` | `actions?(): unknown` | The actions under the body, such as Reply or Report. |
| `replies` | `replies?(): unknown` | The nested `CommentThreadGroupItem` replies. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused tests: [Conversation.dom.test.ts](../../../../tests/unit/presentation/display/Conversation.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
