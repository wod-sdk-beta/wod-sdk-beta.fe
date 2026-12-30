# ColorSwatchPicker

Renders an inline palette of selectable color swatches, arrow-key navigable in both axes.

Source: [ColorSwatchPicker.vue](ColorSwatchPicker.vue).

Public import: `import { ColorSwatchPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- The swatch of the held colour is pressed, its letter case aside; a press of it reports nothing. A pick reports the text of `colors` as it was given.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop           | Type                           | Required | Default     | Meaning                                                                          |
| -------------- | ------------------------------ | -------- | ----------- | -------------------------------------------------------------------------------- |
| `colors`       | `ReadonlyArray<string>`        | yes      | —           | The palette rendered as swatches.                                                |
| `modelValue`   | `string \| null`               | no       | —           | The selected hex, controlled. The `v-model` binding target.                      |
| `defaultValue` | `string \| null`               | no       | —           | The initial selection when uncontrolled.                                         |
| `swatchSize`   | `'xs' \| 'sm' \| 'md' \| 'lg'` | no       | `'md'`      | The size step every swatch renders at.                                           |
| `swatchShape`  | `'square' \| 'circle'`         | no       | `'square'`  | The outline shape every swatch renders with.                                     |
| `isDisabled`   | `boolean`                      | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.          |
| `isReadOnly`   | `boolean`                      | no       | `undefined` | Keeps the selection and refuses changes. Falls back to the surrounding field's.  |
| `id`           | `string`                       | no       | —           | The group's id. Auto-filled from the surrounding field when omitted.             |
| `name`         | `string`                       | no       | —           | The hidden input's name, which submits the selected hex, an empty string for none. |

## Emits

| Event               | Signature                                       | Meaning                                                                     |
| ------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: string \| null];` | Fires when the reader picks a swatch from the palette — the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el }`, the group element. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Behaviour: [ColorControls.dom.test.ts](../../../../tests/unit/presentation/forms/ColorControls.dom.test.ts), [EditableComposerSwatch.dom.test.ts](../../../../tests/unit/presentation/forms/EditableComposerSwatch.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Field disabled/read-only state is checked at mutation boundaries, including synthetic events. Read-only prevents edits without discarding the current value. Where a named hidden mirror is provided, it forwards `form`, omits disabled values and retains read-only values. Localizable default labels follow LocaleProvider while explicit caller text takes precedence.

Read-only: every swatch stays focusable with a default cursor and ignores activation; the group is described as "Read only" (a `group` has no `aria-readonly`).
