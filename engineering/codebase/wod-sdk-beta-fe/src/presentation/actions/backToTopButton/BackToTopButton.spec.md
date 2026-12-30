# BackToTopButton

Renders a floating button that appears past a scroll threshold and returns the page to the top.

Source: [BackToTopButton.vue](BackToTopButton.vue).

Public import: `import { BackToTopButton } from '@wod-sdk-beta/fe/presentation/actions';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- `position` names a corner by the writing direction (`bottom-end`, `bottom-start`, `bottom-center`, `top-end`, `top-start`, `top-center`), through the shared `FloatingCornerClass` map; `end` is the right edge in a left-to-right page and the left edge in a right-to-left one. The physical values `*-right` and `*-left` are gone.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

Inherited contracts: `extends /* @vue-ignore */ ButtonHTMLAttributes`. These members remain part of the component surface.

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `threshold` | `number` | no | `400` | The scroll distance (px) before the button appears. Default 400. |
| `scrollContainer` | `HTMLElement \| null` | no | `null` | The scrollable element to scope to. Defaults to the window. |
| `position` | `FloatingCorner` | no | `FloatingCorner.BottomEnd` | The anchor position on the viewport, named by the writing direction. Default `bottom-end`. |
| `focusTarget` | `string` | no | `undefined` | A CSS selector for the element that takes focus after the click, so focus is not lost when the button hides. Falls back to `main`, then the first focusable element. |
| `label` | `string \| number` | no | `undefined` | The visible label. Omit for icon-only. Prefer the `label` named slot. |
| `type` | `ButtonType` | no | `ButtonType.Button` | The button type. Default `ButtonType.Button`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `label` | `label?(): unknown;` | The visible label beside the arrow. Falls back to the `label` prop, then to icon-only. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Position test: [FloatingPositions.dom.test.ts](../../../../tests/unit/presentation/actions/FloatingPositions.dom.test.ts).
- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
