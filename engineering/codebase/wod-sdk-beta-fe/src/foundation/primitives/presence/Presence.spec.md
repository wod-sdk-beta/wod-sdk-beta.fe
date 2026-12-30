# Presence

Source: [Presence.ts](Presence.ts). Exported from `foundation/primitives`.

Renders one child, clones `data-state` (`open` or `closed`, the `OpenState` enum) onto it, and keeps it mounted after
`isPresent` turns false until the child's own exit animation or transition ends. The consumer styles both ends in its
own classes; `PopMotion` (`foundation/styles`) holds the shared pop. It is not Vue's `<Transition>`: the unmount follows
the child's computed timing, not class hooks.

## Enter

The child mounts `closed`, its styles are flushed, and it flips to `open` in the same task, before any paint. A
transition therefore has its from-state. `closed` is also the exit state, so painting it on enter would play the exit
animation first: the overlay would flash fully drawn, fade out, then fade in.

## Exit

The child flips to `closed` and unmounts at the first of:

- the last of its own animations or transitions ending (an ended property does not count while another runs, and an event
  from a descendant never counts);
- two frames without any animation starting;
- the computed duration plus 100 ms.

While it leaves, everything rendered inside counts as closed: a `DismissableLayer` in it gives up its place on the stack.

None of these waits on `requestAnimationFrame` alone. It never fires in a hidden tab, a prerender or an embedded
webview, and an overlay that never unmounts there would leave a full-window layer over the page.

## Server

The server renders `closed`, which is what the first client render produces, so hydration matches; the enter runs on the
client.

Verification: `tests/unit/foundation/primitives/Presence.dom.test.ts` (no frames), `PresenceEnter.browser.test.ts` (the
enter paint).
