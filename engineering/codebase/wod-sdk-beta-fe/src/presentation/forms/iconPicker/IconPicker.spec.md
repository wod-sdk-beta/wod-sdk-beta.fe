# IconPicker

Renders a searchable grid of icons to pick one from by name.

Source: [IconPicker.vue](IconPicker.vue).

Public import: `import { IconPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is the name of the icon in `icons`; an empty string is none.
- It lies in the page, with no popover. The grid is a `group` of buttons with `aria-pressed`, named by the field or as "Icons"; the field's id and messages land on it.
- The search finds an icon by its name. It works while read-only, since it changes nothing.
- Attributes and `class` reach the panel around the search and the grid.
- A read-only grid keeps its icons in reach, takes the muted surface and is described as "Read only", since a `group` has no `aria-readonly`.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: the name. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back.

## Props

| Prop             | Type                                    | Required | Default                           | Meaning                                                                                          |
| ---------------- | --------------------------------------- | -------- | --------------------------------- | ------------------------------------------------------------------------------------------------ |
| `modelValue`     | `string`                                | no       | —                                 | The picked icon's name, controlled. The `v-model` binding target.                                |
| `defaultValue`   | `string`                                | no       | —                                 | The initial name when uncontrolled.                                                              |
| `icons`          | `Readonly<Record<string, IconAdapter>>` | no       | a set of about fifty lucide icons | The icons to offer, by the name the picker emits.                                                |
| `columns`        | `number`                                | no       | `8`                               | The number of columns of the grid.                                                               |
| `size`           | `number`                                | no       | `20`                              | The size of a glyph, in px.                                                                      |
| `iconButtonSize` | `number`                                | no       | `36`                              | The size of an icon's button, in px.                                                             |
| `searchPlaceholder` | `string`                                | no       | `"Search icons…"`, localized      | The search box's placeholder and accessible name.                                                |
| `isDisabled`     | `boolean`                               | no       | —                                 | The disabled state. Falls back to the surrounding field's state.                                 |
| `isReadOnly`     | `boolean`                               | no       | —                                 | Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. |
| `isInvalid`      | `boolean`                               | no       | —                                 | The invalid state. Falls back to the surrounding field's state.                                  |
| `name`           | `string`                                | no       | —                                 | The hidden input name submitted with the form.                                                   |
| `id`             | `string`                                | no       | —                                 | The id of the group of icons. Auto-filled from `Field` context when omitted.                     |

## Emits

| Event               | Payload          | Meaning                                                                 |
| ------------------- | ---------------- | ----------------------------------------------------------------------- |
| `update:modelValue` | `[name: string]` | Fires when the reader picks an icon, with its name: the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el }`: the rendered panel.

## Verification

- [LocalizedNames.dom.test.ts](../../../../tests/unit/presentation/forms/LocalizedNames.dom.test.ts), [ReadOnlyAria.dom.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyAria.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
