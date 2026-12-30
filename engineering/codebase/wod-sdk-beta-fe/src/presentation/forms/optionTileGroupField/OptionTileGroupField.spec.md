# OptionTileGroupField

Renders the named row an [OptionTilePicker](../optionTilePicker/OptionTilePicker.spec.md) grid stands in, and locks every tile at once.

Source: [OptionTileGroupField.vue](OptionTileGroupField.vue).

Public import: `import { OptionTileGroupField } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Inside a `Field` it takes the id, the description and the invalid state (`data-invalid`), and falls back to its disabled and read-only state. It keeps `label` as its own name.
- Its locks reach every tile, also when it sets one to `false` in a locked `Field`. A read-only group keeps its tiles focusable.
- Disabled, it locks whatever stands inside it, as [FieldsetLayout](../../layout/fieldsetLayout/FieldsetLayout.spec.md) does.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop         | Type      | Required | Default     | Meaning                                                                 |
| ------------ | --------- | -------- | ----------- | ----------------------------------------------------------------------- |
| `label`      | `string`  | yes      | —           | The group's accessible name.                                            |
| `id`         | `string`  | no       | —           | The group's id. Falls back to the surrounding field's.                  |
| `isDisabled` | `boolean` | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`. |
| `isReadOnly` | `boolean` | no       | `undefined` | Keeps the choice and refuses changes. Falls back to the field's.        |
| `canWrap`    | `boolean` | no       | `undefined` | Lets tiles flow onto multiple rows. Default `false` (single row).       |
| `align`      | `Align`   | no       | —           | The main-axis alignment of the tiles. Default `start`.                  |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                                                    |
| --------- | --------------------- | -------------------------------------------------------------------------- |
| `default` | `default(): unknown;` | The `OptionTilePicker` children the fieldset groups and disables together. |

## Exposed handle

`{ el }`: the `<fieldset>`; `null` before mount.

## Verification

- Locks and the field's messages: [ChoiceLocks.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceLocks.dom.test.ts), [ChoiceNames.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceNames.dom.test.ts).
- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
