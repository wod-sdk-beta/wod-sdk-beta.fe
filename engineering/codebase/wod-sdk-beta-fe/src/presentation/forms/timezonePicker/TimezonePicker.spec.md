# TimezonePicker

Renders a searchable picker of IANA time zones, labelled with their UTC offset and ordered west to east.

Source: [TimezonePicker.vue](TimezonePicker.vue).

Public import: `import { TimezonePicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is the IANA zone id (`'Asia/Tashkent'`), or `null`.
- A zone reads `America/New York (GMT-05:00)`, with its offset at `referenceInstant`. Zones sort by offset, then by id.
- The list is every zone of `Intl.supportedValuesOf('timeZone')` with `UTC` first, or `timeZones`. An id the runtime rejects is left out.
- Offsets are read at the mount moment unless `referenceInstant` is given, so labels never shift while the list is open.
- Until the control is first focused or opened, only the picked zone is labelled: labelling all of them takes a formatter each, which a page load would pay for.
- Attributes and `class` reach the closed control: give it an `aria-label` or wrap it in a `Field`.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: the zone id, and an empty string for none. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back.

## Props

| Prop                | Type                    | Required | Default                                     | Meaning                                                                                          |
| ------------------- | ----------------------- | -------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `modelValue`        | `string \| null`        | no       | —                                           | The IANA zone id, controlled. The `v-model` binding target; `null` selects nothing.              |
| `defaultValue`      | `string \| null`        | no       | —                                           | The initial zone id when uncontrolled.                                                           |
| `timeZones`         | `ReadonlyArray<string>` | no       | every zone the runtime supports, plus `UTC` | The zone ids to offer.                                                                           |
| `referenceInstant`  | `Temporal.Instant`      | no       | the moment the picker mounted               | The instant whose UTC offsets label and order the zones.                                         |
| `placeholder`       | `string`                | no       | `"Pick a time zone"`, localized             | The trigger text with no zone picked.                                                            |
| `searchPlaceholder` | `string`                | no       | `"Search time zones…"`, localized           | The search input placeholder.                                                                    |
| `size`              | `InputSize`      | no       | `md`                                        | The size of the closed control.                                                                  |
| `isDisabled`        | `boolean`               | no       | —                                           | The disabled state. Falls back to the surrounding field's state.                                 |
| `isReadOnly`        | `boolean`               | no       | —                                           | Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. |
| `isRequired`        | `boolean`               | no       | —                                           | The required state. Falls back to the surrounding field's state.                                 |
| `isInvalid`         | `boolean`               | no       | —                                           | The invalid state. Falls back to the surrounding field's state.                                  |
| `isClearable`       | `boolean`               | no       | `false`                                     | Whether a × button over the closed control sets the value back to `null`.                        |
| `clearLabel`        | `string`                | no       | `"Clear selection"`, localized              | The × button's accessible name.                                                                  |
| `name`              | `string`                | no       | —                                           | The hidden input name submitted with the form.                                                   |

## Emits

| Event               | Payload                  | Meaning                                                                         |
| ------------------- | ------------------------ | ------------------------------------------------------------------------------- |
| `update:modelValue` | `[zone: string \| null]` | Fires when the reader picks a zone, or clears it to `null`: the `v-model` half. |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- [TimezonePicker.dom.test.ts](../../../../tests/unit/presentation/forms/TimezonePicker.dom.test.ts), [OptionPickerDefects.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPickerDefects.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
