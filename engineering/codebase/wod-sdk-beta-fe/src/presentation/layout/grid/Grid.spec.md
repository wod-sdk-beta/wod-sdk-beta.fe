# Grid

Renders a CSS grid container with column and gap variants, or auto-fill columns by a minimum width.

Source: [Grid.vue](Grid.vue).

Public import: `import { Grid } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop             | Type                                         | Required | Default           | Meaning                                                                                                                                                                                                                                      |
| ---------------- | -------------------------------------------- | -------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`             | `ElementType`                                | no       | `'div'`           | The element or component to render.                                                                                                                                                                                                          |
| `columns`        | `GridColumns \| GridResponsive<GridColumns>` | no       | `GridColumns.Two` | The equal columns, one count (`'3'` emits `grid-cols-3`) or one per breakpoint (`{ base: '1', md: '2' }`).                                                                                                                                   |
| `gap`            | `Gap \| GridResponsive<Gap>`                 | no       | `Gap.Step4`       | The gap between tracks, one step or one per breakpoint (`{ base: '2', lg: '6' }`).                                                                                                                                                           |
| `minColumnWidth` | `SizeValue`                                  | no       | —                 | The minimum column width, a CSS length (`'16rem'`) or a number of pixels. When set, the grid holds as many equal auto-fill columns as fit its own width (4 → 3 → 2 → 1 as it narrows) through `--grid-min-column`, and `columns` is ignored. |

## Emits

None declared.

## Slots

| Slot      | Signature              | Meaning         |
| --------- | ---------------------- | --------------- |
| `default` | `default?(): unknown;` | The grid items. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [GridAutoFill.browser.test.ts](../../../../tests/unit/presentation/layout/GridAutoFill.browser.test.ts) (auto-fill column counts at 1100, 900, 700 and 520 px), [DisplayRequiredProps.dom.test.ts](../../../../tests/unit/presentation/display/DisplayRequiredProps.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
