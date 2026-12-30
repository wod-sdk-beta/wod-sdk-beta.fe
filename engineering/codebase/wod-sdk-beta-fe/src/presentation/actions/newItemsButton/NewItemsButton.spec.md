# NewItemsButton

Renders the `N new` pill over a long collection while live items wait for the reader; activating shows them.
Source: [NewItemsButton.vue](NewItemsButton.vue).

Public import: `import { NewItemsButton } from '@wod-sdk-beta/fe/presentation/actions';`.

## Contract

- Place it inside the scroller, before the list: `<NewItemsButton :loader="loader" />`. It sticks to the scroller's
  top and takes no height.
- Renders only while `loader.pendingCount > 0` — live items that arrived while the reader was away from the start.
- Activation calls `loader.showPending()`: the list scrolls to the start (instant under reduced motion), the pending
  items merge and focus moves to the first. A gap (the head shares no item with the list) resets the collection.
- `class` merges over the sticky wrapper's own classes; every other attribute reaches the wrapper.
- `label(count)` sets the text; without it the locale's `NewItemsButton.label` (`{count} new`), the count formatted.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `loader` | `LoadMore<unknown, unknown, unknown>` | required |
| `label` | `(count: number) => string` | `NewItemsButton.label` |

## Verification

- [LoadMoreButton.browser.test.ts](../../../../tests/unit/presentation/actions/LoadMoreButton.browser.test.ts)
  (chromium, webkit): the pill renders at `pendingCount > 0`, activation scrolls, merges and focuses the first item.
- [LoadMoreTexts.dom.test.ts](../../../../tests/unit/presentation/actions/LoadMoreTexts.dom.test.ts): the locale's
  message and count, and the function prop.
