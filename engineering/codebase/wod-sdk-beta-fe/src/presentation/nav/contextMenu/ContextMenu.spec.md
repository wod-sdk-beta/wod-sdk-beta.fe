# ContextMenu

Renders only its slot, owning the open state and anchor point of the ContextMenu tree below.

Source: [ContextMenu.vue](ContextMenu.vue).

Public import: `import { ContextMenu } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- The menu anchors to the point of the gesture, or to the trigger's corner when a key opened it.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                     |
| --------- | -------------------- | --------------------------- |
| `default` | `default(): unknown` | One `ContextMenuTrigger` and one `ContextMenuContent`. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Interaction guarantees

Focus restoration is owned solely by Menu/FocusScope; closing does not launch a retry loop.
