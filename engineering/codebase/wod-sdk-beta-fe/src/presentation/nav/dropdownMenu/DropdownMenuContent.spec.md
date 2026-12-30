# DropdownMenuContent

Renders the menu surface, anchored to the trigger.

Source: [DropdownMenuContent.vue](DropdownMenuContent.vue).

Public import: `import { DropdownMenuContent } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Mount within `DropdownMenu`; a compound part is not an independent root.
- The surface is a [Menu](../menu/Menu.spec.md), so its keyboard, focus and dismissal apply.
- `class` and every other attribute land on the bordered surface, the `role="menu"` element.
- `variant="glassMenu"` paints the theme's menu glass: `--glass-menu-fill`, `--blur`, `--blur-saturate`, the
  `--glass-edge` hairline and `--glass-menu-shadow`, opaque where blur is unavailable or
  `prefers-reduced-transparency` asks.
- A surface that scrolls takes `max-h-*` with `overflow-y-auto` in `class`; a `MenuSeparator` still meets its edges.
- ArrowUp on the trigger opens at the last enabled row; every other open starts at the first.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `variant` | `SurfaceVariant` | no | `raised` | The visual recipe. |
| `tone` | `Tone` | no | — | The color tone the recipe is tinted with. |
| `radius` | `SurfaceRadius` | no | `md` | The corner rounding. |
| `padding` | `SurfacePadding` | no | `xs` | The inner spacing step. |
| `elevation` | `SurfaceElevation` | no | the recipe's own | The shadow depth. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The menu rows. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [MenuSurfaces.dom.test.ts](../../../../tests/unit/presentation/nav/MenuSurfaces.dom.test.ts) · [MenuLayers.browser.test.ts](../../../../tests/unit/presentation/nav/MenuLayers.browser.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
