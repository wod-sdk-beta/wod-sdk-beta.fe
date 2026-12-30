# AddressEditor

Renders the parts of a postal address, whose region and postal code follow the country.

Source: [AddressEditor.vue](AddressEditor.vue).

Public import: `import { AddressEditor } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is controlled through `v-model` or seeded once by its default. Only the reader's own edits emit.
- The country is any ISO 3166-1 region, found by its name or code, or `XX`, "Other", for one outside the list. It names the region and the postal code; for the United States and Canada the region is picked from a list. Another country clears the region.
- A browser's autofill reaches every part. A picker has an unseen text field beside it for that: a filled country is read by its code or by its name in the page's language, the reader's languages or English, and a filled region by its code. An unknown text changes nothing.
- With a `name` the form submits each part as `{name}.{part}`.
- Inside a `Field` the root is the group its label names; each part has a label of its own and takes only the locks.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included. Read-only keeps the value submitted.
- A form reset asks for the first value again, once, through the outermost owner; a cancelled reset changes nothing.

## Touch

The parts are [SelectPicker](../selectPicker/SelectPicker.spec.md)s and [TextInput](../textInput/TextInput.spec.md)s, and grow under a finger as those do.

## Props

| Prop           | Type      | Required | Default | Meaning                                                                                         |
| -------------- | --------- | -------- | ------- | ----------------------------------------------------------------------------------------------- |
| `modelValue`   | `Address` | no       | —       | The address, controlled. The `v-model` binding target.                                          |
| `defaultValue` | `Address` | no       | —       | The initial address when uncontrolled. Default an empty one in the United States.               |
| `isDisabled`   | `boolean` | no       | —       | Disables every part. Falls back to the surrounding field's `isDisabled`.                        |
| `isReadOnly`   | `boolean` | no       | —       | Keeps the address but blocks changes. Falls back to the surrounding field's `isReadOnly`.       |
| `isCompact`    | `boolean` | no       | —       | Whether the city, region and postal code stack in one column instead of three. Default `false`. |
| `name`         | `string`  | no       | —       | The prefix the form submits each part under: `{name}.line1` and so on.                          |
| `id`           | `string`  | no       | —       | The root's id. Default the surrounding field's.                                                 |

## Emits

| Event               | Payload              | Meaning                                                 |
| ------------------- | -------------------- | ------------------------------------------------------- |
| `update:modelValue` | `[address: Address]` | Fires when the reader edits a part. The `v-model` half. |

## Slots

None declared.

## Parts

An internal [AutofillInput](AutofillInput.spec.md) beside each picker. `AddressAutofillExtensions` maps its text to a code.

## Accessible names

`AddressEditor.*` for the shared labels and `CountryPicker.*` for the words of the country's panel.

The region and the postal code are named by `AddressRegion.{country}` and `AddressPostalCode.{country}`; a country without one takes `AddressEditor.region` and `AddressEditor.postalCode`, never its English word. With neither message the country's own English word shows, such as "State" and "ZIP code".

## Exposed handle

`{ el }`: the rendered root.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [AddressEditor.dom.test.ts](../../../../tests/unit/presentation/forms/AddressEditor.dom.test.ts).
