# MenubarContent

Renders the menu surface for one bar entry.

Source: [MenubarContent.vue](MenubarContent.vue).

Public import: `import { MenubarContent } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Mount within a `MenubarMenu` of a `Menubar`; a compound part is not an independent root.
- The surface is a [Menu](../menu/Menu.spec.md), so its keyboard, focus and dismissal apply. An inline arrow a row
  leaves unused opens the menu beside this one.
- A closing menu returns focus to its own trigger, also one opened by a switch from the menu beside it.
- `class` and every other attribute land on the bordered surface, the `role="menu"` element.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `placement` | `Placement` | no | `bottom-start` | Where the menu sits against its trigger. |
| `offset` | `number` | no | `4` | The distance between trigger and menu in px. |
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
- Focused test references: [MenuSurfaces.dom.test.ts](../../../../tests/unit/presentation/nav/MenuSurfaces.dom.test.ts) · [MenuVector.browser.test.ts](../../../../tests/unit/presentation/nav/MenuVector.browser.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
