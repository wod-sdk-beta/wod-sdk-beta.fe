# AppShellHeader

Renders the shell's sticky top bar into the `header` grid area.

Source: [AppShellHeader.vue](AppShellHeader.vue).

Public import: `import { AppShellHeader } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- `height` sizes the bar (`sm` 3rem · `md` 3.5rem · `lg` 4rem); `auto` keeps the default as a minimum and lets
  wrapped content grow it.
- `variant` picks the surface from the `Navbar` scale (`NavbarVariant`): `glass` paints the `surface-glass` chrome
  material at the theme's glass strength — `--glass-fill` (unset, the card at 75%), `--blur` (12px) and
  `--blur-saturate` (100%) — opaque where blur is unsupported or reduced transparency is requested. Its bottom border
  takes `--glass-edge` (unset, `--color-border`) and the bar takes `--glass-shadow` (unset, none). The `ocharo` theme
  sets the approved frame values.
- It is the page's banner landmark: a `Navbar` inside renders a plain row that fills the bar instead of a second
  `<header>`, and leaves the border and surface to this bar.
- In a `document` shell it reports its height to the shell, which pins the sidebar and the aside below it: the fixed
  step, or for `auto` the height it measures as its content wraps. In a `region` shell nothing is measured.
- Attributes and `class` land on the `header`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `height` | `AppShellHeaderHeight` | no | `md` | The bar height; `auto` grows with wrapped content. |
| `variant` | `NavbarVariant` | no | `solid` | The surface: `solid`, `glass` (the theme's chrome glass) or `transparent`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | The bar's content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts).
- Focused tests: [ShellRegions.dom.test.ts](../../../../tests/unit/presentation/layout/ShellRegions.dom.test.ts): the heights, the surface and the banner · [AppShellGrid.browser.test.ts](../../../../tests/unit/presentation/layout/AppShellGrid.browser.test.ts): the rails under each height · [Glass.browser.test.ts](../../../../tests/unit/foundation/styles/Glass.browser.test.ts): the computed glass.
