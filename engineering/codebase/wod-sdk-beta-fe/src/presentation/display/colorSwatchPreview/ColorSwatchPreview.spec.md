# ColorSwatchPreview

Renders a color pill over a checkerboard backdrop — a `<button>` when given a click listener, else a `<div>`.

Source: [ColorSwatchPreview.vue](ColorSwatchPreview.vue).

Public import: `import { ColorSwatchPreview } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The button form is named by `title`, else by `color`, through hidden text, which an `aria-label`, an `aria-labelledby` or a label element replaces.
- Forced colors keep the swatch's own color.
- Any click listener, `.once` included, renders the `<button>` form; attributes first bound after mount reach the root.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `color` | `string` | no | `'#000000'` | Any CSS color string. |
| `size` | `Exclude<Size, 'xl'>` | no | `Size.Md` | The swatch size step. |
| `shape` | `Extract<Shape, 'square' \| 'circle'>` | no | `Shape.Square` | The swatch outline shape. |
| `isSelected` | `boolean` | no | `undefined` | Draws the selection ring; the button form also reports it through `aria-pressed`. |
| `isDisabled` | `boolean` | no | `undefined` | Dims the swatch and disables the button form. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Forced-colors test: [SmallDisplayForcedColors.browser.test.ts](../../../../tests/unit/presentation/display/SmallDisplayForcedColors.browser.test.ts).
- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test: [SmallDisplayRoots.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayRoots.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
