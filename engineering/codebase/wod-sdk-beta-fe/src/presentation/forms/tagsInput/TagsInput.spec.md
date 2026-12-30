# TagsInput

Renders committed tags as pills beside a free-form input — Enter, comma or Tab commits the next one.

Source: [TagsInput.vue](TagsInput.vue).

Public import: `import { TagsInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- Composing Enter/Tab and delimiters do not commit a tag, the Enter Safari sends right after the composition included.
- A delimiter commits as a key and as text, since a phone keyboard sends no key for it; the delimiter itself never stays in the field.
- A disabled or read-only field commits nothing, on a blur neither.
- Each close button is named after its tag (`TagsInput.removeTag`, `Remove {label}`). Closing a focused one hands the focus to the next close button, else to the draft field.
- The frame draws the focus ring of the draft field, which has no box of its own.
- With a `name`, a form submits one entry per tag under it, and nothing while there are no tags.
- A required field marks the draft input `aria-required`, never natively `required`: the tags are the value.
- Tab may commit a nonempty draft while keeping native keyboard navigation.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop               | Type                       | Required | Default                              | Meaning                                                                                               |
| ------------------ | -------------------------- | -------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `size`             | `InputSize`                | no       | —                                    | The control size.                                                                                     |
| `modelValue`       | `ReadonlyArray<string>`    | no       | —                                    | The committed tags, controlled. The `v-model` binding target.                                         |
| `defaultValue`     | `ReadonlyArray<string>`    | no       | —                                    | The initial tags when uncontrolled.                                                                   |
| `inputValue`       | `string`                   | no       | —                                    | The in-flight text, controlled. The `v-model:input-value` binding target.                             |
| `placeholder`      | `string`                   | no       | `'Add tag…'`                         | The empty-state placeholder.                                                                          |
| `delimiters`       | `ReadonlyArray<string>`    | no       | `() => [',']`                        | The characters that commit the current input. Enter and Tab always do.                                |
| `validate`         | `(tag: string) => boolean` | no       | `(t: string) => t.trim().length > 0` | Decides which tags commit; a prop, since it returns a verdict. Default: non-empty after trim.         |
| `canAddDuplicates` | `boolean`                  | no       | `false`                              | Whether the same tag may be committed twice. Default `false`.                                         |
| `maxTags`          | `number`                   | no       | —                                    | The cap on committed tags.                                                                            |
| `isInvalid`        | `boolean`                  | no       | `undefined`                          | Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. |
| `name`             | `string`                   | no       | —                                    | The field name; each tag submits under it, one entry per tag.                                         |
| `tagVariant`       | `Tone`                     | no       | `'neutral'`                          | The color treatment of the tags.                                                                      |
| `id`               | `string`                   | no       | —                                    | The control's id. Auto-filled from `Field` context when omitted.                                      |
| `isDisabled`       | `boolean`                  | no       | `undefined`                          | The disabled state. Falls back to the surrounding field's `isDisabled`.                               |
| `isReadOnly`       | `boolean`                  | no       | `undefined`                          | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`.               |
| `isRequired`       | `boolean`                  | no       | `undefined`                          | Marks the draft field required. Falls back to the surrounding field's `isRequired`.                   |

## Emits

| Event               | Signature                                             | Meaning                                                                                  |
| ------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [tags: ReadonlyArray<string>];` | Fires when the reader commits or removes a tag — the `v-model` half.                     |
| `update:inputValue` | `'update:inputValue': [input: string];`               | Fires when the reader edits the uncommitted draft text — the `v-model:input-value` half. |

## Slots

None declared.

## Exposed handle

`{ el: input }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Reset regressions: [CompositeReset.dom.test.ts](../../../../tests/unit/presentation/forms/CompositeReset.dom.test.ts).

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [InputInteraction.dom.test.ts](../../../../tests/unit/presentation/forms/InputInteraction.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
