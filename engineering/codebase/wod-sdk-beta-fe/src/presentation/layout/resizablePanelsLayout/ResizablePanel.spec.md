# ResizablePanel

Renders one pane of a `<ResizablePanelsLayout>` group.

Source: [ResizablePanel.vue](ResizablePanel.vue).

Public import: `import { ResizablePanel } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Mount within `ResizablePanelsLayout`; a compound part is not an independent root.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `defaultSize` | `number` | no | `100` | The share the pane takes before any resize, and the weight a reset restores. |
| `minSize` | `number` | no | `0` | The smallest share a resize may leave the pane. |
| `maxSize` | `number` | no | `100` | The largest share a resize may give the pane. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The pane content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
