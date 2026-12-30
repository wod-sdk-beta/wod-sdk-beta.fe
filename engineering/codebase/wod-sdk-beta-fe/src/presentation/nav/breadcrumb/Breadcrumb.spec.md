# Breadcrumb

Renders a linear trail of links and separators marking where the reader stands.

Source: [Breadcrumb.vue](Breadcrumb.vue).

Public import: `import { Breadcrumb } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Each ancestor with an `href` is a native anchor in normal Tab order; the last item is plain text marked
  `aria-current="page"`, and so is any item without an `href`, unmarked.
- An `href` with an unsafe scheme (`javascript:`) is not written to the page.
- The separators point the reading way in right-to-left.
- With `onNavigate`, a plain left click on a link whose `href` starts with one `/` is handed to the app's router in
  place of the page load. A modified click, another origin and a protocol-relative `//` address stay the browser's.
- The landmark's name is the caller's `aria-label`, else the localized `Breadcrumb.breadcrumb`. Attributes and `class` land on the `nav`.

## Props

| Prop           | Type                                           | Required | Default | Meaning                                                                                                                                   |
| -------------- | ---------------------------------------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `items`        | `ReadonlyArray<BreadcrumbItem>`                | yes      | —       | The trail from the root to the current place, which is the last item.                                                                     |
| `isSingleLine` | `boolean`                                      | no       | `false` | Keeps the trail on one line: items shorten with an ellipsis, the current page is emphasised, and below `md` only the last two items show. |
| `onNavigate`   | `(href: string, event: MouseEvent) => unknown` | no       | —       | Opens an in-app link on a plain click. Bind it as `@navigate`; it is a prop, so its presence replaces the page load.                      |

`BreadcrumbItem`: `label: string | number` · `href?: string`.

## Emits

None declared.

## Slots

| Slot        | Signature                                                          | Meaning                                             |
| ----------- | ------------------------------------------------------------------ | --------------------------------------------------- |
| `label`     | `label?(props: { item: BreadcrumbItem; index: number }): unknown;` | The rich override for an item's `label`.            |
| `separator` | `separator?(): unknown;`                                           | The separator between two items; default a chevron. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts).
- Focused tests: [Breadcrumb.dom.test.ts](../../../../tests/unit/presentation/nav/Breadcrumb.dom.test.ts): the links, the current place and `onNavigate` · [BreadcrumbSingleLine.dom.test.ts](../../../../tests/unit/presentation/nav/BreadcrumbSingleLine.dom.test.ts): the one-line trail.
