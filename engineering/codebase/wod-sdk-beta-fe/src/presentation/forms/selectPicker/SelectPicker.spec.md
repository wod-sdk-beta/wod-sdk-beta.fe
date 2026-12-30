# SelectPicker

Renders a control that opens a list to pick one value from: from its `options`, or from the parts in its slot.

Source: [SelectPicker.vue](SelectPicker.vue).

Public import: `import { SelectPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- `options` are `PickerOption`s: `{ value, label, description?, icon?, searchText?, isDisabled? }`. `optionsOf(labels)` makes them from an enum's label record, or from a record of options without their `value`, in the record's order.
- The value is one option's `value`. A pick closes the panel, the picked option's own included, which changes nothing.
- `null` is none: the control shows the `placeholder`. An option may carry `null` as its value, such as an "All" row; then the control shows its label and the list marks it. It still submits an empty string and has nothing to clear.
- The payload type holds `null` only while `isClearable`, or when an option carries it: `v-model` binds a ref with no `null` in it.
- With no default slot, attributes, `id` and `class` reach the closed control, and `aria-label` names the panel too. With a default slot the root renders no element, so `class` goes on the parts; `aria-label` still names a control that has no name of its own.
- `placeholder`, `size`, `width`, `isFullWidth`, `isSearchable`, `searchPlaceholder`, `noResultsLabel` and `hasTriggerWidth` are defaults for the parts; a part's own prop wins.
- The closed control shows the picked option's label before the first open, whichever way the options arrive: `options`, slotted items (in groups, loaded late, or changed from outside), then `getOptionLabel`, then the serialized value. While `isLoading` a value with no label yet shows the `loadingLabel`, never itself. A label outlives its option. Options win over a slotted item only until its row mounts.
- `isEqual` compares values, for objects that are written anew; without it two equal objects are two values. It is never called with `null`.
- The search and type-to-select compare through `OptionSearchExtensions`: case, accents and apostrophe variants do not count.
- The panel opens with the picked row highlighted and in sight. The panel and its list take the name of the closed control, set on the root or on a `SelectPickerTrigger`.
- Nothing can be picked while disabled, read-only or loading. A read-only control stays focusable with `aria-readonly`, never opens and keeps its value.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: `serializeValue(value)`, else `String(value)`, and an empty string for none. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back.

## Options

What a product has, and how it becomes `options`:

```vue
<!-- An enum's label record, in its order. -->
<SelectPicker v-model="status" :options="optionsOf(StatusLabels)" aria-label="Status" />

<!-- Objects with an id: keep the id in the model. -->
<SelectPicker v-model="ownerId" :options="users.map(({ id, name }) => ({ value: id, label: name }))" />

<!-- The object itself in the model: say what makes two equal, and what the form submits. -->
<SelectPicker
  v-model="owner"
  :options="users.map((user) => ({ value: user, label: user.name }))"
  :is-equal="Equality.byKey((user) => user.id)"
  :serialize-value="(user) => user.id"
  name="owner"
/>

<!-- A value that may be missing (`Status | null`): a placeholder, and a way back to none. -->
<SelectPicker v-model="status" :options="optionsOf(StatusLabels)" placeholder="No status" is-clearable />

<!-- An "All" row, for a filter whose `null` means every one. Use `''` in place of `null` when the model does. -->
<SelectPicker v-model="status" :options="[{ value: null, label: 'All statuses' }, ...optionsOf(StatusLabels)]" />

<!-- A disabled option: in the record when it always is, on the list when it depends. -->
<SelectPicker v-model="plan" :options="optionsOf({ free: 'Free', team: { label: 'Team', isDisabled: true } })" />
<SelectPicker
  v-model="plan"
  :options="optionsOf(PlanLabels).map((plan) => ({ ...plan, isDisabled: !canPick(plan.value) }))"
/>

<!-- Options on their way: a spinner, no picks, and the loading text in place of an id the reader cannot read. -->
<SelectPicker v-model="ownerId" :options="owners.data ?? []" :is-loading="owners.isPending" />

<!-- A label that is not a string: a number as it is; more than text in the `option` slot, over a text label. -->
<SelectPicker v-model="pageSize" :options="[10, 25, 50].map((size) => ({ value: size, label: size }))" />
<SelectPicker v-model="color" :options="colors">
  <template #option="{ option }"><ColorDot :hex="option.hex" /> {{ option.label }}</template>
</SelectPicker>
```

`label` stays text because the closed control, the search, type-to-select and assistive technology read it. To draw more than text in the closed control too, fill the slot of a `SelectPickerValue`.

## Three ways to use it

```vue
<!-- The options draw the control and its rows. -->
<SelectPicker v-model="status" :options="optionsOf(StatusLabels)" aria-label="Status" />

<!-- The same options, in a richer row. -->
<SelectPicker v-model="kind" :options="kinds" aria-label="Kind">
  <template #option="{ option }">{{ option.label }} <Badge>{{ option.count }}</Badge></template>
</SelectPicker>

<!-- Its parts, for groups, separators and rows of its own. -->
<SelectPicker v-model="status">
  <SelectPickerTrigger aria-label="Status" />
  <SelectPickerContent>
    <SelectPickerItem value="" label="All" />
    <ListboxPickerSeparator />
    <SelectPickerItem v-for="status in statuses" :key="status.value" v-bind="status" />
  </SelectPickerContent>
</SelectPicker>
```

A `SelectPickerContent` with no rows of its own draws the root's `options`, so a styled trigger or panel does not need the loop either.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                        | Touch change                                                                                      | Kind           |
| ------------------------------ | ------------------------------------------------------------------------------------------------- | -------------- |
| field box, sizes `sm` and `md` | 32px / 40px → at least 44px tall, text centred                                                    | visible height |
| field text, every size         | 14px / 12px → 16px (`pointer-coarse:text-base`), so iOS never zooms the page into a focused field | text size      |
| trigger value end              | stops 44px short of the clear button; the value truncates earlier                                 | width          |
| listbox rows                   | at least 44px tall, content centred (the `ListboxPicker` rows)                                    | visible height |

## Props

| Prop                | Type                                       | Required | Default                         | Meaning                                                                                                      |
| ------------------- | ------------------------------------------ | -------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `options`           | `ReadonlyArray<TOption & PickerOption<T>>` | no       | —                               | The choices. With no default slot they are the rows; with one they only label the closed control.            |
| `modelValue`        | `T \| null`                                | no       | —                               | The picked value, controlled. The `v-model` binding target; `null` is none, or the option whose value it is. |
| `defaultValue`      | `T \| null`                                | no       | —                               | The initial value when uncontrolled.                                                                         |
| `isEqual`           | `EqualityComparer<T>`                      | no       | `Equality.strictEquals`         | Compares two values other than `null`.                                                                       |
| `isClearable`       | `boolean & TClearable`                     | no       | `false`                         | Whether a × button over the closed control sets the value back to `null`.                                    |
| `clearLabel`        | `string`                                   | no       | `"Clear selection"`, localized  | The × button's accessible name.                                                                              |
| `isLoading`         | `boolean`                                  | no       | `false`                         | Whether the options are still on their way: a spinner replaces the chevron and nothing can be picked.        |
| `loadingLabel`      | `string`                                   | no       | `"Loading options…"`, localized | The text announced and shown in the panel while loading.                                                     |
| `isDisabled`        | `boolean`                                  | no       | —                               | The disabled state. Falls back to the surrounding field's state.                                             |
| `isReadOnly`        | `boolean`                                  | no       | —                               | Prevents changes while keeping the value submitted. Falls back to the surrounding field's state.             |
| `isRequired`        | `boolean`                                  | no       | —                               | The required state. Falls back to the surrounding field's state.                                             |
| `isInvalid`         | `boolean`                                  | no       | —                               | The invalid state. Falls back to the surrounding field's state.                                              |
| `id`                | `string`                                   | no       | —                               | The closed control's id. Auto-filled from `Field` context when omitted.                                      |
| `name`              | `string`                                   | no       | —                               | The hidden input name submitted with the form.                                                               |
| `serializeValue`    | `(value: T) => string`                     | no       | `String(value)`                 | Writes a value for the form.                                                                                 |
| `getOptionLabel`    | `(value: T) => string \| number \| null`   | no       | —                               | Labels a value no option carries.                                                                            |
| `open`              | `boolean`                                  | no       | —                               | The panel's open state, controlled. The `v-model:open` binding target.                                       |
| `defaultOpen`       | `boolean`                                  | no       | `false`                         | The initial open state when uncontrolled.                                                                    |
| `placement`         | `Placement`                                | no       | `bottom`                        | The side of the closed control the panel opens on.                                                           |
| `placeholder`       | `string \| number`                         | no       | —                               | The text of the closed control with nothing picked.                                                          |
| `size`              | `InputSize`                         | no       | `md`                            | The size of the closed control.                                                                              |
| `width`             | `SizeValue`                                | no       | —                               | The width of the closed control: a number is px, a string any CSS length. Wins over `isFullWidth`.           |
| `isFullWidth`       | `boolean`                                  | no       | `true`                          | Whether the closed control fills its container; `false` sizes it to its value.                               |
| `isSearchable`      | `boolean`                                  | no       | `false`                         | Whether the panel has a search box over its rows.                                                            |
| `searchPlaceholder` | `string`                                   | no       | `"Search…"`, localized          | The search box's placeholder and accessible name.                                                            |
| `noResultsLabel`    | `string \| number`                         | no       | `"No results"`, localized       | The text shown when the search matches nothing.                                                              |
| `hasTriggerWidth`   | `boolean`                                  | no       | `false`                         | Whether the panel is as wide as the closed control and truncates long rows.                                  |

## Emits

| Event               | Payload                               | Meaning                                                                                    |
| ------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `update:modelValue` | `[value: PickedValue<T, TClearable>]` | Fires when the reader picks an option, or clears the value to `null` — the `v-model` half. |
| `update:open`       | `[open: boolean]`                     | Fires when the reader opens or closes the panel — the `v-model:open` half.                 |

## Slots

| Slot      | Signature                                      | Meaning                                                                                       |
| --------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `default` | `default?(): unknown`                          | The parts, in place of the default ones: a `SelectPickerTrigger` and a `SelectPickerContent`. |
| `option`  | `option?(props: { option: TOption }): unknown` | Replaces the content of an option's row while `options` draw the list.                        |

## Exposed handle

`{ el }`: the button of the closed control.

## Verification

- [SelectPickerShapes.dom.test.ts](../../../../tests/unit/presentation/forms/SelectPickerShapes.dom.test.ts) (one block per example above), [SelectPickerOptions.dom.test.ts](../../../../tests/unit/presentation/forms/SelectPickerOptions.dom.test.ts), [OptionPick.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPick.dom.test.ts), [SelectRegistry.dom.test.ts](../../../../tests/unit/presentation/forms/SelectRegistry.dom.test.ts), [PickerClosedLabel.browser.test.ts](../../../../tests/unit/presentation/forms/PickerClosedLabel.browser.test.ts), [PickerLongList.browser.test.ts](../../../../tests/unit/presentation/forms/PickerLongList.browser.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
