# UseRootAttrs

Splits a component's fallthrough attributes into a merged `class` and everything else.

Source: [UseRootAttrs.ts](UseRootAttrs.ts).

Public import: `import { useRootAttrs } from '@wod-sdk-beta/fe/foundation/styles';`.

## Contract

- `useRootAttrs(base?, owned?)` returns two computeds, `classes` and `rest`. Call it in `setup()`.
- The component sets `inheritAttrs: false` itself; without it the attributes land on the root twice.
- `classes` is `cn(base?.(), attrs.class)`, so a conflicting caller class wins over `base`.
- `base` is a getter. It re-runs when a ref or prop it reads changes; a plain value it reads does not re-run it.
- `rest` holds every other fallthrough attribute and listener, including ones first bound after mount.
- `owned` lists raw attribute keys (`'aria-label'`, `'onKeydown'`) to leave out of `rest`; `class` is always left out.
- A listener bound with a modifier has its own key: `onClick` does not cover `onClickOnce` or `onClickCapture`.
- Bind `classes` and `rest` on one element, or `classes` on the wrapper and `rest` on an inner control.

## Why `rest` reads `class`

Vue's `useAttrs()` subscribes a `computed` on a property read, not on key listing. A filter over
`Object.entries(attrs)` reads nothing while the bag is empty, so it never updates when an attribute appears.
