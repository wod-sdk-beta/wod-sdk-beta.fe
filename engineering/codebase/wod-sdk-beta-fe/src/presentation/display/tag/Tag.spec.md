# Tag

Renders a pill with an optional close button, shown only when the consumer binds `@close`.

Source: [Tag.vue](Tag.vue).

Public import: `import { Tag } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Any `@close` listener, `.once` included, shows the close button.
- The close button stays a 16px box in the dense pill; under a coarse pointer an invisible 44px square centred on it (`pointer-coarse:after:`) takes the tap, so the pill keeps its height.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `variant` | `Tone` | no | `'neutral'` | The tone of the fill. |
| `size` | `ControlSize` | no | `'sm'` | The size step: `sm` (compact, content height) · `md` (`h-7`) · `lg` (`h-8`). |
| `shape` | `Extract<Shape, 'default' \| 'pill'>` | no | `'default'` | The silhouette: `default` · `pill` (fully rounded ends). |
| `closeLabel` | `string` | no | `'Remove'` | The accessible label of the close button, localized `Tag.closeLabel`. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `close` | `close: [];` | Fires when the close (×) button is clicked. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | The tag's copy. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Right-to-left test: [SmallDisplayRightToLeft.browser.test.ts](../../../../tests/unit/presentation/display/SmallDisplayRightToLeft.browser.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [TagShapes.dom.test.ts](../../../../tests/unit/presentation/display/TagShapes.dom.test.ts), [SmallDisplayRoots.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayRoots.dom.test.ts), [Forms.regression.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.regression.dom.test.ts), [InputInteraction.dom.test.ts](../../../../tests/unit/presentation/forms/InputInteraction.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
