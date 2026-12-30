# TableOfContents

Renders a page's outline, given as `items` or read from the headings of `source`, and marks the section in view.

Source: [TableOfContents.vue](TableOfContents.vue).

Public import: `import { TableOfContents } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- An entry is indented from the start of the line by its `depth`.
- `items` wins over `source`. The headings of `source` are read when it, `items` or `headingSelector` changes; a
  heading without an id is left out. An empty outline renders nothing.
- The entry of the topmost section in view (`useScrollSpy`) carries `aria-current="location"`; `activeId` overrides it,
  and `null` marks none.
- With `canUpdateHash` false a plain click scrolls the heading into view and focuses it, adding `tabindex="-1"` when
  needed, so the next Tab continues from its section. A modified click stays a plain link.
- Attributes and `class` land on the `nav`.

## Props

| Prop              | Type                                 | Required | Default            | Meaning                                                                          |
| ----------------- | ------------------------------------ | -------- | ------------------ | -------------------------------------------------------------------------------- |
| `items`           | `ReadonlyArray<TableOfContentsItem>` | no       | read from `source` | The outline's headings: `id`, `label` and `depth?`.                              |
| `source`          | `HTMLElement \| null`                | no       | —                  | The element whose headings are read; pass the element of a template ref.         |
| `headingSelector` | `string`                             | no       | `'h2, h3'`         | The selector of the headings read from `source`.                                 |
| `activeId`        | `string \| null`                     | no       | `undefined`        | The id of the marked entry; omitted, it follows the scroll.                      |
| `isSticky`        | `boolean`                            | no       | `false`            | Sticks the outline to the top of its scroll area.                                |
| `canUpdateHash`   | `boolean`                            | no       | `true`             | Whether an entry writes its `#id` into the URL; `false` suits a hash-routed app. |

## Emits

None declared.

## Slots

| Slot    | Signature                                                               | Meaning                                  |
| ------- | ----------------------------------------------------------------------- | ---------------------------------------- |
| `label` | `label?(props: { item: TableOfContentsItem; index: number }): unknown;` | The rich override for an item's `label`. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts).
- Focused tests: [TableOfContents.dom.test.ts](../../../../tests/unit/presentation/nav/TableOfContents.dom.test.ts): the entries and both ways to follow one.
