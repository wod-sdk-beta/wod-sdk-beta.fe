# Pagination

Renders a compact page-number row with prev / next arrows and ellipses for skipped ranges.

Source: [Pagination.vue](Pagination.vue).

Public import: `import { Pagination } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- The caller owns the page: `page` is read from the prop, and picking another page reports it through `update:page`.
- A `pageCount` that is not a positive whole number renders one page; `page` is truncated and kept inside the range; a
  `siblings` that is not finite reads as `1` and a negative one as `0`. At most 50 neighbours a side are drawn.
- Picking the current page reports nothing.
- The arrows point the reading way in right-to-left.
- Attributes and `class` land on the `nav`.
- Page buttons are 32px under either pointer; under a coarse one an invisible hit area centred on each
  (`CoarseHitArea`) takes the tap, so the numbers keep their place. It is 44px tall and, along the row, the button
  plus its 4px gap (`--coarse-hit-gap-x`), so neighbours tile edge to edge and never share a tap. A row too long for
  its container wraps onto the next line under a coarse pointer, 12px apart, rather than run past it; a fine pointer
  keeps one line.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                        | Touch change                                                                                                                                | Kind                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| page button                    | none visible: the 32px box stays; its hit area is 44px tall and the box plus 4px wide                                                       | dense along the row |
| row too long for its container | wraps onto the next line, 12px between lines (`pointer-coarse:flex-wrap pointer-coarse:gap-y-3`), so a wrapped row's hit areas tile at 44px | layout              |

## Props

| Prop            | Type      | Required | Default | Meaning                                                                                   |
| --------------- | --------- | -------- | ------- | ----------------------------------------------------------------------------------------- |
| `pageCount`     | `number`  | yes      | —       | The page count.                                                                           |
| `page`          | `number`  | yes      | —       | The current page (1-based). The `v-model:page` binding target.                            |
| `siblings`      | `number`  | no       | `1`     | The number of page buttons surrounding the current. Default `1` (so 1 + current + 1 = 3). |
| `showFirstLast` | `boolean` | no       | `true`  | Shows the first/last buttons beside prev/next and the numbers. Default `true`.            |

## Emits

| Event         | Signature                        | Meaning                                                                |
| ------------- | -------------------------------- | ---------------------------------------------------------------------- |
| `update:page` | `'update:page': [page: number];` | Fires when the reader picks a different page; the `v-model:page` half. |

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts).
- Focused tests: [Pagination.dom.test.ts](../../../../tests/unit/presentation/nav/Pagination.dom.test.ts): the row, the bounds, the reported page and the first and last buttons · [TabsAndPaginationTouchTarget.browser.test.ts](../../../../tests/unit/presentation/nav/TabsAndPaginationTouchTarget.browser.test.ts): the hit areas and the wrapping row.
