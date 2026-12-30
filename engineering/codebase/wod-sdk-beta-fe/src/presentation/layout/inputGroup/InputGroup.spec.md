# InputGroup

Renders a row or column of inputs as one connected control, collapsing the radii where they meet.

Source: [InputGroup.vue](InputGroup.vue).

Public import: `import { InputGroup } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- The neighbours share one border and only the outer ends are rounded, mirrored in right-to-left.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop          | Type          | Required | Default                  | Meaning          |
| ------------- | ------------- | -------- | ------------------------ | ---------------- |
| `orientation` | `Orientation` | no       | `Orientation.Horizontal` | The layout axis. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning              |
| --------- | -------------------- | -------------------- |
| `default` | `default(): unknown` | The joined controls. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
