# OptionTilePicker

Renders one square, icon-only tile of a preset grid inside an [OptionTileGroupField](../optionTileGroupField/OptionTileGroupField.spec.md), where the parent holds the choice and one is always chosen; use a [ToggleGroup](../toggleGroup/ToggleGroup.spec.md) for text, for several choices or for none.

Source: [OptionTilePicker.vue](OptionTilePicker.vue).

Public import: `import { OptionTilePicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- `label` is the native tooltip, and the tooltip names the tile: the glyph is hidden from assistive technology and there is no `aria-label`, which would be read twice. Find a tile by its role and name, or by `title`.
- It is a `ToggleInput`, so a disabled or read-only `Field` locks it; a read-only tile stays focusable and chooses nothing.

## Props

Inherited contracts: `extends /* @vue-ignore */ Omit<
ToggleInputProps,
'modelValue' | 'defaultValue' | 'onUpdate:modelValue' | 'children' | OwnedAttribute | 'title' | 'variant' | 'shape'

> `. These members remain part of the component surface.

| Prop         | Type        | Required | Default     | Meaning                                                                             |
| ------------ | ----------- | -------- | ----------- | ----------------------------------------------------------------------------------- |
| `isSelected` | `boolean`   | yes      | —           | Whether this tile is the chosen one.                                                |
| `label`      | `string`    | yes      | —           | The accessible label + native tooltip — the tile is icon-only, so this is its name. |
| `tone`       | `ColorTone` | no       | `'primary'` | The semantic tone palette.                                                          |
| `size`       | `Size`      | no       | `'sm'`      | The tile size.                                                                      |
| `isDisabled` | `boolean`   | no       | `undefined` | Disables the tile; falls back to the surrounding field.                             |
| `isReadOnly` | `boolean`   | no       | `undefined` | Keeps the choice and refuses changes; falls back to the surrounding field.          |

## Emits

| Event    | Signature     | Meaning                                                                    |
| -------- | ------------- | -------------------------------------------------------------------------- |
| `select` | `select: [];` | Fires when this tile is selected. Re-selecting the active tile is a no-op. |

## Slots

| Slot      | Signature             | Meaning                                                                                    |
| --------- | --------------------- | ------------------------------------------------------------------------------------------ |
| `default` | `default(): unknown;` | The tile's glyph — an icon, letter, or swatch. The tile is icon-only, so `label` names it. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Read-only: [ChoiceProps.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceProps.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
