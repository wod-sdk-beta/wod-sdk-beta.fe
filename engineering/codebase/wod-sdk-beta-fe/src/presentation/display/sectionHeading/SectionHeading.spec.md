# SectionHeading

Renders a section header: a `Heading` title, an optional `Text` description, and an actions slot.

Source: [SectionHeading.vue](SectionHeading.vue).

Public import: `import { SectionHeading } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- The actions stand at the end of the row and wrap onto the next line where it is too narrow, so they never widen the page.
- Attributes and `class` land on the root.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `title` | `string \| number` | no | — | The heading's text. The `title` slot is its rich override, so a caller that fills it need not pass the prop. |
| `description` | `string \| number` | no | — | The optional description below the title. |
| `level` | `HeadingLevel` | no | `2` | The heading element's level. |
| `size` | `Extract<HeadingSize, 'md' \| 'lg' \| 'xl' \| '2xl'>` | no | `lg` | The title size. |
| `hasBorder` | `boolean` | no | `true` | The border under the header. |
| `isSkeleton` | `boolean` | no | `undefined` | Keeps border and layout; the title, description and actions draw their skeletons. Defaults to the nearest `DataRegion` first load. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `title` | `title?(): unknown;` | The rich override for the `title` prop. |
| `description` | `description?(): unknown;` | The rich override for the `description` prop. |
| `actions` | `actions?(): unknown;` | The controls at the end of the row, usually buttons. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts).
- Focused tests: [SectionHeading.dom.test.ts](../../../../tests/unit/presentation/display/SectionHeading.dom.test.ts): the border and the attributes · [PageHeaderWrap.browser.test.ts](../../../../tests/unit/presentation/layout/PageHeaderWrap.browser.test.ts): the wrapping actions.
