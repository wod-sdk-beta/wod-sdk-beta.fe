# AppShellFooter

Renders the shell's bottom bar into the `footer` grid area.

Source: [AppShellFooter.vue](AppShellFooter.vue).

Public import: `import { AppShellFooter } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- It is the page's `contentinfo` landmark.
- Attributes and `class` land on the `footer`.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | The bar's content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts).
