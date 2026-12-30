# FieldsetLayout

Renders a semantic `<fieldset>` grouping related controls, labelled by a `LegendText` child.

Source: [FieldsetLayout.vue](FieldsetLayout.vue).

Public import: `import { FieldsetLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Disabled, it locks every control inside, not only the native ones: sliders, list boxes, canvases, drop zones and
  anything a control teleports. A control's own `isDisabled={false}`, a `Field` in between and a nested open fieldset
  cannot undo it. A native `disabled` attribute locks the same way.
- The controls of its `LegendText` are the exception, as with a native `<legend>`: they stay open unless a fieldset
  further out is disabled.
- A control of your own reads the lock with `useFormLock()` from `foundation/primitives`.
- The root sets no margin of its own, so a parent's spacing (`space-y-*`, `gap`) applies.

## Props

| Prop         | Type      | Required | Default | Meaning                                                               |
| ------------ | --------- | -------- | ------- | --------------------------------------------------------------------- |
| `isDisabled` | `boolean` | no       | `false` | Sets the native `disabled` attribute and locks every control inside. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown;` | The grouped controls, plus the `LegendText` naming them. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- The lock: [FieldsetLock.dom.test.ts](../../../../tests/unit/presentation/forms/FieldsetLock.dom.test.ts) and the lock matrix of [FieldWiring.dom.test.ts](../../../../tests/unit/presentation/forms/FieldWiring.dom.test.ts).
- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
