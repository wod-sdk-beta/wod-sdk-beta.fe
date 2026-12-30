# ScrollSpy

Renders its slot with the id of the topmost section in view; it draws nothing itself.

Source: [ScrollSpy.vue](ScrollSpy.vue).

Public import: `import { ScrollSpy, useScrollSpy } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- The sections are looked up by id once the component is mounted, so they may render in its own slot; a changed prop
  starts a new observer, and a new list with the same ids or thresholds changes nothing.
- `activeId` is `null` until the first intersection and while no section is in view.
- `useScrollSpy(ids, options)` is the same behaviour as a composable; its options take a value, a ref or a getter. It returns the
  id as a read-only ref.

## Props

| Prop         | Type                              | Required | Default            | Meaning                                                |
| ------------ | --------------------------------- | -------- | ------------------ | ------------------------------------------------------ |
| `ids`        | `ReadonlyArray<string>`           | yes      | —                  | The sections' element ids, in document order.          |
| `rootMargin` | `string`                          | no       | `0px 0px -60% 0px` | The margins around the observed area.                  |
| `threshold`  | `number \| ReadonlyArray<number>` | no       | `0`                | The visible share of a section that counts as in view. |
| `root`       | `Element \| Document \| null`     | no       | the viewport       | The scrolling element observed within.                 |

## Emits

| Event           | Signature                                | Meaning                                                                                  |
| --------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| `active-change` | `'active-change': [id: string \| null];` | Fires when a different section becomes the topmost in view; fires once on mount as well. |

## Slots

| Slot      | Signature                                                 | Meaning                                      |
| --------- | --------------------------------------------------------- | -------------------------------------------- |
| `default` | `default?(props: { activeId: string \| null }): unknown;` | The content that follows the reader's place. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts).
- Focused tests: [ScrollSpy.dom.test.ts](../../../../tests/unit/presentation/nav/ScrollSpy.dom.test.ts): the topmost section and its changes.
