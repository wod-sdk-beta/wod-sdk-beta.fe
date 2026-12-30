# EmptyState

Renders plain, muted, centered no-results copy within the owning collection region. Explicit slots remain available.

Source: [EmptyState.vue](EmptyState.vue).

Public import: `import { EmptyState } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Default empty collection copy adds no card, background, border, heading hierarchy or actions; page actions and Refresh remain in the toolbar.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `title` | `string \| number` | yes | — | The empty collection copy; the `title` slot is the rich override. |
| `description` | `string \| number` | no | `undefined` | The copy below the title; the `description` slot is the rich override. |
| `icon` | `IconAdapter` | no | `undefined` | The glyph in the tinted disc above the copy, 20 · 24 · 32px by size; the `icon` slot wins. |
| `size` | `ControlSize` | no | `Size.Md` | The visual size. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `icon` | `icon?(): unknown` | The icon, centered in a tinted disc, in place of the `icon` prop. |
| `title` | `title?(): unknown` | The copy, in place of the `title` prop. |
| `description` | `description?(): unknown` | The copy below the title, in place of the `description` prop. |
| `actions` | `actions?(): unknown` | The actions, usually one or two `Button`s. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test: [EmptyState.dom.test.ts](../../../../tests/unit/presentation/display/EmptyState.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
