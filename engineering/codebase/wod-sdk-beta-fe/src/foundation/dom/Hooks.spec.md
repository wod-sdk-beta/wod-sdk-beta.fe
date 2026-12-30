# Element hooks

Source: [hooks](hooks). Public import: `@wod-sdk-beta/fe/foundation/dom`.

## useIsDocumentVisible

```ts
const isDocumentVisible = useIsDocumentVisible();
```

`false` while the page is hidden: a background tab, a minimised window, a locked screen. Motion and polling a reader
cannot see hold on it. It is `true` on a server and until the client has read the page, so hydration matches, and every
reader shares one `visibilitychange` listener.

## useHideOnScroll

The phone pattern that hands a tall page the bar's space. The hook only decides; the caller hides the bar, typically
with a negative top margin that collapses its row so the region grows into the space.

- Travel is summed in the current direction and restarts when the direction flips. `tolerance` px down beyond
  `threshold` from the top hides the bar; the same up, or a return within `threshold`, shows it.
- The bar hides only on a page taller than its view by more than the bar's height plus `threshold`, measured as if
  the bar shows: hiding grows the region by the bar's height, so a barely tall page would hide, clamp and flicker.
- After a change scrolling is ignored for `settleMs` and the offset is read again, as the browser may clamp it.
- Focus moving into the hidden bar shows it, for a keyboard user tabbing into it.

## useStepFocus

```ts
useStepFocus(step, (current) => (current === SignUpStep.Code ? codeHeading.value : detailsHeading.value));
```

A keyboard or screen-reader user lands on the new step, not on a control that is gone. Focus moves only when `step`
changes, after the new step renders; a step without a heading takes none.

## useHasListener, useHasSlot

```ts
const canDismiss = useHasListener('dismiss');
const hasDescriptionSlot = useHasSlot('description');
```

What the parent binds, for an affordance that shows only then. Neither `slots` nor the vnode's listeners are reactive, so
`computed(() => Boolean(slots.description))` keeps its first answer; both hooks look again before each update. A slot the
parent passes counts as filled even when it renders nothing.

Vue updates no child when only a declared emit's listener changes, as in `v-on="{ close: canClose ? close : undefined }"`,
so `useHasListener` also looks again after each update of the parent. A parent takes one `updated` hook however many
children listen, a child leaves it on unmount, and only a child whose answer changed renders again.

## useDirectionChange

Internal to the SDK: `useVirtualList` and `useScrollEdges` read it. It runs a callback when a `dir` attribute anywhere
in the element's document flips the element's computed direction. A direction set by CSS alone is not watched.
