# CountryPicker

Renders a searchable picker of countries that stores the code and shows each flag and local name.

Source: [CountryPicker.vue](CountryPicker.vue) · [CountryPickerOptions.vue](CountryPickerOptions.vue) (the rows, internal) · [CountryPickerExtensions.ts](CountryPickerExtensions.ts).

Public import: `import { CountryPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is the uppercase ISO 3166-1 alpha-2 code (`'UZ'`), or `null`.
- The list is every region ([RegionCodes](../../../foundation/i18n/RegionCodes.spec.md)), or `countries`: codes are uppercased, unknown ones dropped and repeats collapsed.
- Names come from `Intl.DisplayNames` in the nearest `LocaleProvider`'s locale or the `locale` prop, in English where the runtime has none. A row is a flag and a name, sorted by name.
- `preferred` codes come first in the order given, then a rule that hides during a search, then the rest. One outside `countries` is dropped.
- The search box is always on. It finds a country by its local name, its English name and its code, whatever the case, accents or apostrophes: `Uzbekistan`, `O‘zbekiston`, `ozbekiston`, `Узбекистан` and `uz` all find UZ.
- A value outside `countries` still shows its flag and name.
- Attributes and `class` reach the closed control: give it an `aria-label` or wrap it in a `Field`.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: the code, and an empty string for none. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back.

## Props

| Prop                | Type                    | Required | Default                           | Meaning                                                                                                   |
| ------------------- | ----------------------- | -------- | --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `modelValue`        | `string \| null`        | no       | —                                 | The ISO 3166-1 alpha-2 code, uppercase, controlled. The `v-model` binding target; `null` selects nothing. |
| `defaultValue`      | `string \| null`        | no       | —                                 | The initial code when uncontrolled.                                                                       |
| `preferred`         | `ReadonlyArray<string>` | no       | —                                 | The codes listed first, in the order given, with a rule before the rest — `['UZ', 'KZ', 'KG']`.           |
| `countries`         | `ReadonlyArray<string>` | no       | every ISO 3166-1 alpha-2 region   | The codes to offer. Unknown codes are ignored.                                                            |
| `locale`            | `string`                | no       | the nearest locale provider's     | The language the names are written in.                                                                    |
| `placeholder`       | `string`                | no       | `"Select a country"`, localized   | The trigger text with no country picked.                                                                  |
| `searchPlaceholder` | `string`                | no       | `"Search countries…"`, localized  | The search input placeholder.                                                                             |
| `noResultsLabel`    | `string`                | no       | `"No countries found"`, localized | The text shown when the search matches nothing.                                                           |
| `size`              | `InputSize`      | no       | `md`                              | The size of the closed control.                                                                           |
| `isDisabled`        | `boolean`               | no       | —                                 | The disabled state. Falls back to the surrounding field's state.                                          |
| `isReadOnly`        | `boolean`               | no       | —                                 | Prevents changes while keeping the value submitted. Falls back to the surrounding field's state.          |
| `isRequired`        | `boolean`               | no       | —                                 | The required state. Falls back to the surrounding field's state.                                          |
| `isInvalid`         | `boolean`               | no       | —                                 | The invalid state. Falls back to the surrounding field's state.                                           |
| `isClearable`       | `boolean`               | no       | `false`                           | Whether a × button over the closed control sets the value back to `null`.                                 |
| `clearLabel`        | `string`                | no       | `"Clear selection"`, localized    | The × button's accessible name.                                                                           |
| `name`              | `string`                | no       | —                                 | The hidden input name submitted with the form.                                                            |

## Emits

| Event               | Payload                  | Meaning                                                                                                     |
| ------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `update:modelValue` | `[code: string \| null]` | Fires when the reader picks a country, with its uppercase code, or clears it to `null`: the `v-model` half. |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- [CountryPicker.dom.test.ts](../../../../tests/unit/presentation/forms/CountryPicker.dom.test.ts), [OptionPickerDefects.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPickerDefects.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
