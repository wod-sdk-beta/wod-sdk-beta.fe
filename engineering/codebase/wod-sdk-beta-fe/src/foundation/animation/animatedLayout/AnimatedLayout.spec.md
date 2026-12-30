# AnimatedLayout

Source: [AnimatedLayout.ts](AnimatedLayout.ts). Exported from `foundation/animation`.

`AnimatedLayout` is a Vue component authored with `defineComponent` and a render function. Its primary role is a rendered container, so it has a component folder even though the implementation is TypeScript rather than an SFC. `AnimatedLayoutProps` remains public.

The default slot renders inside one `div`; caller `class` and `style` fall through to that container. `isEnabled` defaults to true. Optional `durationMs`, `easing` and `isReducedMotion` are forwarded to the FLIP animation helper. Explicit `isReducedMotion` overrides the device preference.

Direct slot children receive `data-flip-key` derived from their Vue key. Use stable, unique string/number keys and child components with a single DOM root that forwards attributes. Unkeyed children use positional indices and cannot be tracked reliably through reordering. The component keeps each child's box from its last commit, then animates the surviving ones from that geometry to the one they have now. New or removed children appear/disappear without enter/exit choreography.

The kept boxes are read again once the viewport has stopped resizing (100 ms after the last `resize`), by one window listener for all mounted groups and with no layout read before that. An update while the viewport is still resizing moves its children at once, and so does one that comes while a run a resize found under way has not ended.

Disabled and reduced-motion paths preserve the committed layout. A run under way is cancelled by the next update and on scope disposal. Layout/class choices remain caller-owned; the component does not provide list semantics, drag behavior or announcements.

Behaviour: [LayoutMotion.dom.test.ts](../../../../tests/unit/foundation/animation/LayoutMotion.dom.test.ts); real geometry and reflows: [LayoutMotion.browser.test.ts](../../../../tests/unit/foundation/animation/LayoutMotion.browser.test.ts).

## Notes on `AnimatedLayout.ts`

The multi-child FLIP: a container that animates its children to their new positions whenever their order or
count changes. List reordering, filtering, sorting, drag-drop settle.

AUTHORED AS `defineComponent` IN PLAIN TS, not as an SFC, because its whole job is vnode manipulation — it
clones each slot child to stamp an identity attribute on it, which a template cannot express. Same shape as
`foundation/primitives`' `Slot` / `Presence`.

DELIBERATELY SMALL. It is `useFlip`'s loop, not a layout engine — no enter/exit choreography, no shared-element
transitions, no spring physics. Children that mount or unmount simply appear/disappear at their final spot
(`Presence` is the primitive for enter/exit); only the SURVIVING children are animated, which is precisely the
case CSS cannot do at all.

NON-OBVIOUS DECISIONS:

 - IDENTITY COMES FROM `key`, NOT DOM ORDER. Order is the thing that changes, so a positional index cannot
   identify a child across updates. Each child vnode is cloned with a `data-flip-key` carrying its Vue key,
   and rects are stored in a `Map` under it. The cost: a child must let unknown attributes fall through to
   its DOM node — intrinsic elements (`<li>`, `<div>`) do this for free, a component must keep the default
   `inheritAttrs: true` and render a single root. An unkeyed child gets a positional key and so is not
   tracked across a reorder; that is inherent (Vue cannot track it either), not a gap to fix here.

 - THE TRIGGER IS THE COMPONENT'S OWN UPDATE, NOT A WATCHER. The trigger is "the children rendered differently",
   which is not expressible as a watch source. `onMounted` and `onUpdated` run after the patch and before paint, and
   keep where the children went in page coordinates, the scroll around each added. Nothing is measured before a patch:
   by then an earlier sibling of the container may have left the DOM. A scroll in between stays out of the move, and a
   viewport resize has the boxes read again. Another reflow with no update of this component (content put above the
   group, a child growing by its own state) counts with the next one. A run still under way is measured where it is on
   screen, so an interrupted move continues from there. A child that renders nothing keeps no box.

 - MEASURE ALL, THEN PLAY ALL. Two passes, not one interleaved loop: starting an animation on child 1 dirties
   style state, so measuring child 2 afterwards would force a fresh layout recalc per child (layout thrash on
   a long list).
