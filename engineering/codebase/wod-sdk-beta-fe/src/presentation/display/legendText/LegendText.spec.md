# LegendText

Renders a `<legend>` styled to match `LabelText`, naming the group of controls a `FieldsetLayout` wraps.

Source: [LegendText.vue](LegendText.vue).

Public import: `import { LegendText } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- A control inside stays usable while its own [FieldsetLayout](../../layout/fieldsetLayout/FieldsetLayout.spec.md) is disabled, as in a native `<legend>`, so a switch there can turn the group on. A disabled fieldset further out locks it, and so does a `Field` around it.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The group's name. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused tests: [SmallDisplayRoots.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayRoots.dom.test.ts) and, for the lock, [FieldsetLock.dom.test.ts](../../../../tests/unit/presentation/forms/FieldsetLock.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
