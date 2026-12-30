# useScrollEdges

Which sides of a sideways scroller have more to scroll to, and the fade that says so.

Source: [UseScrollEdges.ts](UseScrollEdges.ts).

Public import: `import { useScrollEdges, scrollEdgeMask } from '@wod-sdk-beta/fe/presentation/layout';`.

## Use

```ts
const { hasLeft, hasRight } = useScrollEdges(strip);
const mask = computed(() => scrollEdgeMask({ hasLeft: hasLeft.value, hasRight: hasRight.value }));
```

## Contract

- `useScrollEdges(target)` returns `{ hasLeft, hasRight, update }`. It reads on a scroll, a window resize, a change of
  the scroller's or a child's size, a child added or removed and a `dir` change that flips the scroller;
  `update()` covers what it cannot see.
- No element gives `false` on both sides, and a server render reads nothing.
- A position within 1px of an end counts as that end.
- `scrollEdgesOf(element)` is the same reading from `scrollLeft`, `scrollWidth` and `clientWidth`, with no hook.
- `scrollEdgeMask({ hasLeft, hasRight }, size?)` builds a `mask-image` gradient over the sides that have more, and
  `undefined` when neither does. `size` defaults to `EdgeFadeSize` (`1.75rem`).
- The sides are physical in both reading directions: a right-to-left scroller at its start has more on the left.
- Measures that are not an element are read as a left-to-right scroller's.

## Verification

- Focused tests: [UseScrollEdges.dom.test.ts](../../../../tests/unit/presentation/layout/UseScrollEdges.dom.test.ts).
