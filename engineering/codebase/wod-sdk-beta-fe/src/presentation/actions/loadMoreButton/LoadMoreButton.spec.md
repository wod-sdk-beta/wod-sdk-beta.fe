# LoadMoreButton

Renders the end of a long collection loaded by `useLoadMore`: the `Show more` gate, its hidden automatic twin and one
status line. Source: [LoadMoreButton.vue](LoadMoreButton.vue).

Public import: `import { LoadMoreButton } from '@wod-sdk-beta/fe/presentation/actions';`.

## Contract

- Place it right after the list, bound to the same handle: `<LoadMoreButton :loader="loader" />`.
- `gated`: an outline `Button` with `label` (default `Show more`) and a fade over the list's last rows; the fade is
  `aria-hidden` and lets the pointer through. Activation calls `loader.showMore()`; focus moves to the first new item
  without a visible ring after a pointer press. The button shows its loading state while the page is in flight.
- `automatic`: the button stays in the tab order but is visually hidden (`sr-only` on a wrapper) until it holds focus,
  so a keyboard reader can still load the next page on Enter; the pointer reader loads by scrolling.
- `firstLoad`, `unavailable` and `end`: no button.
- One `role="status"` `aria-live="polite"` line: it says nothing during the first load (`DataRegion` announces that),
  one line per landed page and one at the end. Two pages that read the same are both announced; live items that join the
  start of the list are not a page and are not announced.
- `class` merges over the root's own classes; every other attribute reaches the root.
- Every string is a prop, else the locale's message: `LoadMoreButton.label` (`Show more`), `.loaded`
  (`{added} more loaded`), `.loadedOfTotal` (`{added} more loaded, {loaded} of {total}`) and `.allLoaded`
  (`All {loaded} loaded`). The counts of a message are formatted for the locale; a function prop takes numbers.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `loader` | `LoadMore<unknown, unknown, unknown>` | required |
| `label` | `string` | `LoadMoreButton.label` |
| `announceLoaded` | `(added: number, loaded: number, total?: number) => string` | `.loaded` / `.loadedOfTotal` |
| `announceEnd` | `(loaded: number) => string` | `.allLoaded` |

## Verification

- [LoadMoreButton.browser.test.ts](../../../../tests/unit/presentation/actions/LoadMoreButton.browser.test.ts)
  (chromium, webkit): keyboard only (Tab to `Show more`, Enter focuses item 31, Tab never lands on `body`, the button
  leaves at the end), the automatic twin revealed on focus, pointer press without a ring, one polite status line,
  `aria-busy`, the `aria-hidden` fade and no axe violations in `gated` and `automatic`.
- [LoadMoreTexts.dom.test.ts](../../../../tests/unit/presentation/actions/LoadMoreTexts.dom.test.ts): the locale's
  messages and counts, and the function props.
