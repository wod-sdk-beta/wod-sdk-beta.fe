# CommandPaletteModalGroup

Renders a group of palette items under a heading.

Source: [CommandPaletteModalGroup.vue](CommandPaletteModalGroup.vue).

Public import: `import { CommandPaletteModalGroup } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- A `role="group"` named by its heading; without a heading, name it with an `aria-label`.
- Attributes and `class` reach the group.

## Props

| Prop    | Type               | Required | Default | Meaning                                                                    |
| ------- | ------------------ | -------- | ------- | -------------------------------------------------------------------------- |
| `label` | `string \| number` | no       | —       | The heading, which names the group. The `label` slot is the rich override. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                                 |
| --------- | -------------------- | --------------------------------------- |
| `default` | `default(): unknown` | The items of the group.                 |
| `label`   | `label?(): unknown`  | The rich override for the `label` prop. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- [CommandPaletteModal.dom.test.ts](../../../../tests/unit/presentation/overlays/CommandPaletteModal.dom.test.ts) — the group name.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
