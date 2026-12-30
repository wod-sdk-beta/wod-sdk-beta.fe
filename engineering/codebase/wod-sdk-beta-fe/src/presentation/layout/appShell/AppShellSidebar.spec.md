# AppShellSidebar

Renders the side navigation rail — the `sidebar` grid area above `sidebarBreakpoint`, a start-edge `Drawer` below it.

Source: [AppShellSidebar.vue](AppShellSidebar.vue).

Public import: `import { AppShellSidebar } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- It needs an `AppShell` around it, which decides its width, its breakpoint and whether the drawer is open.
- `variant` picks the rail's surface from the `Navbar` scale (`NavbarVariant`): `solid` is the card fill; `glass`
  paints the `surface-glass-side` material at the theme's glass strength — `--glass-side-fill` (unset,
  `--glass-fill`, else the card at 75%), `--blur` and `--blur-saturate` — opaque where blur is unsupported or
  reduced transparency is requested, with its end border in `--glass-edge`; `transparent` paints none. Below the
  breakpoint, a `glass` sidebar's drawer takes the `glassMenu` surface.
- The rail is an `aside` (below the breakpoint, a drawer) holding a plain `div`: the navigation landmark is the `SidebarMenu` the slot carries, so the shell has one `nav`, not two nested.
- The drawer is a dialog named by `drawerLabel`, else by the `aria-label` attribute, else by the localized
  `AppShellSidebar.drawerLabel` (`'Navigation'`); the name shows to assistive technology only.
- `class` lands on the rail, or on the box inside the drawer. Every other attribute lands on the rail, or on the
  drawer's panel.
- In a `document` shell the rail sticks below the header, at the shell's `--shell-header-height`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `variant` | `NavbarVariant` | no | `solid` | The surface: `solid`, `glass` (the theme's sidebar glass) or `transparent`. |
| `drawerLabel` | `string` | no | the `aria-label`, else locale `Navigation` | The drawer's accessible name below the breakpoint. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | The navigation, a `SidebarMenu` with its own landmark. |

## Exposed handle

`{ el }`: the rail; `null` while the sidebar is a drawer.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts).
- Focused tests: [AppShellSidebar.dom.test.ts](../../../../tests/unit/presentation/layout/AppShellSidebar.dom.test.ts): the drawer's name and attributes · [ShellRegions.dom.test.ts](../../../../tests/unit/presentation/layout/ShellRegions.dom.test.ts): the surface · [AppShellGrid.browser.test.ts](../../../../tests/unit/presentation/layout/AppShellGrid.browser.test.ts): the rail under each header height · [Glass.browser.test.ts](../../../../tests/unit/foundation/styles/Glass.browser.test.ts): the computed glass.
