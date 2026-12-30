# MenuGroup

Renders a labelled `role="group"` band of menu items.

Source: [MenuGroup.vue](MenuGroup.vue).

Public import: `import { MenuGroup } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- The heading names the group (`aria-labelledby`); a group with neither `label` nor `#label` draws none.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop    | Type               | Required | Default | Meaning                                           |
| ------- | ------------------ | -------- | ------- | ------------------------------------------------- |
| `label` | `string \| number` | no       | —       | The group heading; `#label` is the rich override. |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                 |
| --------- | --------------------- | --------------------------------------- |
| `default` | `default(): unknown;` | The grouped rows.                       |
| `label`   | `label?(): unknown;`  | The rich override for the `label` prop. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
