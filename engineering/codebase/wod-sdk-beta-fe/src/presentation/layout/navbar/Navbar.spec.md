# Navbar

Renders a lightweight header band (`<header>`) with `start` / `center` / `end` slots laid out in a row inside a centered `ContainerLayout`.

Source: [Navbar.vue](Navbar.vue).

Public import: `import { Navbar } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Shares its orientation with the `NavItem`s inside: in a top bar each sizes to its label, in a rail each fills the row.
- Renders a `<header>` banner on its own. Inside an `AppShellHeader`, which is already the banner, it renders a `<div>` that fills the bar's row and defaults to no border, a `transparent` surface and the host's height; explicit `as`, `hasBorder`, `variant`, `tone` and `height` still win.
- Without a `center` the `end` is pushed to the far edge of the bar.
- `glass` paints the `surface-glass` material: the theme's `--glass-fill` (unset, the card at 75%), `--blur`
  (12px) and `--blur-saturate`, with the border in `--glass-edge` (unset, `--color-border`) and the
  `--glass-shadow` (unset, none). It is the solid card where blur is unsupported or reduced transparency is asked.
- Attributes and `class` land on the bar; `containerAttrs` and `containerClass` on the inner container.

## Props

| Prop             | Type                           | Required | Default                                       | Meaning                                                                                                                                                         |
| ---------------- | ------------------------------ | -------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`             | `NavbarElement`                | no       | `header`; `div` in an `AppShellHeader`        | The element: `header` (a banner landmark) or `div` (none).                                                                                                      |
| `containerAttrs` | `HTMLAttributes`               | no       | —                                             | Native attributes forwarded to the inner `ContainerLayout`; its `class` is merged last.                                                                         |
| `containerClass` | `HTMLAttributes['class']`      | no       | —                                             | Convenience class for the inner `ContainerLayout`, merged after `containerAttrs.class`.                                                                         |
| `containerSize`  | `ContainerLayoutProps['size']` | no       | —                                             | The max-width of the inner centered `ContainerLayout`. Passthrough to `ContainerLayout.size`. Default `lg`.                                                     |
| `height`         | `ControlSize`                  | no       | —                                             | The band height. Default `md`.                                                                                                                                  |
| `isSticky`       | `boolean`                      | no       | `false`                                       | The sticky pinning of the bar to the top of the scroll container. Default `false` (non-sticky).                                                                 |
| `tone`           | `Tone`                         | no       | —                                             | The tinted background tone for the band — painted with the shadow-less `subtle` surface. Omitted, `variant` decides.                                            |
| `hasBorder`      | `boolean`                      | no       | `true`; `false` in an `AppShellHeader`        | The bottom border under the bar (the end border for a rail).                                                                                                    |
| `orientation`    | `Orientation`                  | no       | `horizontal`                                  | A full-width top bar (`start` / `center` / `end` in a row) or a full-height rail (`start` at the top, `center` scrolling, `end` at the foot).                   |
| `variant`        | `NavbarVariant`                | no       | `solid`; `transparent` in an `AppShellHeader` | The surface: `solid`, `glass` (the theme's chrome glass, opaque where blur or transparency is unavailable or unwanted) or `transparent`. A `tone` overrides it. |

## Emits

None declared.

## Slots

| Slot      | Signature              | Meaning                                                                                                             |
| --------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `start`   | `start?(): unknown;`   | The leading slot — laid out at the start of the row (brand / logo / nav links).                                     |
| `center`  | `center?(): unknown;`  | The centre slot — laid out in the middle of the row (search / primary nav).                                         |
| `end`     | `end?(): unknown;`     | The trailing slot — laid out at the end of the row (actions / avatar / CTA).                                        |
| `default` | `default?(): unknown;` | The raw row content — replaces the `start` / `center` / `end` slot layout when provided. Use for fully custom bars. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts).
- Focused tests: [Navbar.dom.test.ts](../../../../tests/unit/presentation/layout/Navbar.dom.test.ts): the container, the element, pinning and the border · [ShellNavigation.dom.test.ts](../../../../tests/unit/presentation/layout/ShellNavigation.dom.test.ts): the items of a top bar and a rail · [NavbarInShell.browser.test.ts](../../../../tests/unit/presentation/layout/NavbarInShell.browser.test.ts): the bar in the shell header.
