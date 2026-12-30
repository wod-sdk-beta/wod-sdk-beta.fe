# Menu

Renders the anchored, focus-trapped menu surface the arrow keys walk.

Source: [Menu.vue](Menu.vue).

Public import: `import { Menu } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- `open` is the caller's: the menu requests a close through `update:open` and closes once the prop changes.
- `variant="glassMenu"` paints the theme's menu glass: `--glass-menu-fill`, `--blur`, `--blur-saturate`, the
  `--glass-edge` hairline and `--glass-menu-shadow`; opaque where blur is unavailable or reduced transparency is asked.
- `class` and every other attribute land on the bordered surface, the `role="menu"` element. The surface is one flex
  column, so it can scroll itself: `max-h-*` with `overflow-y-auto` on it needs no inner panel.
- The surface mounts on open and unmounts after its exit animation; a closed menu keeps no positioner, focus scope or
  dismiss layer. It paints at `z-popover`, the modal's tier, below a toast: of it and a dialog, the one opened later is
  on top.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element | Touch change | Kind |
|---|---|---|
| item rows | at least 44px tall (`pointer-coarse:min-h-11`), content centred: a dense list's 44px row is the platform norm | visible height |

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `open` | `boolean` | no | `false` | The open state; the caller owns it and `update:open` requests a change. |
| `anchor` | `HTMLElement \| null` | yes | — | The element the surface anchors to. |
| `placement` | `Placement` | no | `bottom-start` | Where the surface sits against the anchor. |
| `offset` | `number` | no | `6` | The distance between anchor and surface in px. |
| `initialFocus` | `MenuEdge` | no | `first` | The row that takes focus on open. |
| `returnFocus` | `() => HTMLElement \| null` | no | — | The focus target of a close, when it is not the element focused before the open. |
| `variant` | `SurfaceVariant` | no | `raised` | The visual recipe. |
| `tone` | `Tone` | no | — | The color tone the recipe is tinted with. |
| `radius` | `SurfaceRadius` | no | `md` | The corner rounding. |
| `padding` | `SurfacePadding` | no | `xs` | The inner spacing step. |
| `elevation` | `SurfaceElevation` | no | the recipe's own | The shadow depth. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:open` | `'update:open': [open: boolean];` | Fires when the menu asks to close — Escape, an outside press, Tab or a selection. |
| `keydown` | `keydown: [event: KeyboardEvent];` | Fires on a key press ahead of the menu's own handling; `preventDefault()` opts out of it. |

## Slots

| Slot      | Signature            | Meaning                     |
| --------- | -------------------- | --------------------------- |
| `default` | `default(): unknown` | The rows — `MenuItem`, `MenuCheckboxItem`, `MenuRadioGroup`, `MenuSub`, `MenuGroup`, `MenuLabel`, `MenuSeparator`. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [LiveValues.dom.test.ts](../../../../tests/unit/presentation/nav/LiveValues.dom.test.ts) · [MenuVector.dom.test.ts](../../../../tests/unit/presentation/nav/MenuVector.dom.test.ts) · [MenuSurfaces.dom.test.ts](../../../../tests/unit/presentation/nav/MenuSurfaces.dom.test.ts) · [MenuLayers.browser.test.ts](../../../../tests/unit/presentation/nav/MenuLayers.browser.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Interaction guarantees

`returnFocus` passes through to FocusScope. Typeahead matches the live DOM order and labels, whatever the case, accents or apostrophes, skips disabled items and avoids intercepting editable children. Composition and caller-cancelled keys remain untouched.

`initialFocus` picks the first or the last row, and applies again when the menu reopens during its exit. The opening
focus scrolls the surface to that row, never the page. A menu that is closing ignores its rows, so a second click
activates nothing.

A mouse move over an enabled row focuses it, so pointer and keyboard share one highlight; leaving a row returns focus to the surface. Touch and pen never move the highlight.

## Menu trees

- A `Menu` rendered by `MenuSubContent` is a submenu; every other `Menu` roots its own tree.
- A selection or Tab anywhere in the tree closes the root, which emits `update:open`; submenus unmount with it.
- Escape and an outside press close the topmost surface first. A submenu closes the whole tree for a press on the page and only itself for a press on a sibling surface or the root anchor.
- A submenu does not trap focus; the root's focus scope contains every submenu surface through its logical descendants.
- Only one sibling submenu stays open. A mouse resting on another row closes it after 250 ms unless the pointer reaches the submenu; an arrow-key or typeahead move to another row closes it at once.
