# AppShellContent

Renders the page's padded content inside `AppShellMain`, which owns the scrolling.

Source: [AppShellContent.vue](AppShellContent.vue).

Public import: `import { AppShellContent } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- `gutter` pads the content (`none` · `sm` 1rem · `md` 1.5rem · `lg` the default, equal on all four sides and widening
  with the viewport: 12px, 24px from `sm`, 32px from `xl`).
- `maxWidth` wraps the content in a centered container capped at a `ContainerLayoutSize` step or a CSS length; without
  it the content spans the region and no container renders.
- Attributes and `class` land on the root; the container carries `data-content-container`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `gutter` | `Extract<Padding, 'none' \| 'sm' \| 'md' \| 'lg'>` | no | `lg` | The padding around the content. |
| `maxWidth` | `ContainerLayoutSize \| SizeValue` | no | — | Caps and centers the content; number = px. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | The page's content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts).
- Focused tests: [ShellRegions.dom.test.ts](../../../../tests/unit/presentation/layout/ShellRegions.dom.test.ts): the gutter and the container.
