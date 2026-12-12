# CheckboxInput

Renders a native checkbox behind a custom visual — 6 variants × 5 tones, plus an indeterminate dash.

Source: [CheckboxInput.vue](CheckboxInput.vue).

Public import: `import { CheckboxInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- `size` takes presets only (`CheckboxInputSize`, a const enum in `CheckboxInput.variants.ts`) and the tone is the only colour dial: no box or colour override, and a brand hue is the theme's `--color-primary` set in the app stylesheet.
- Under a coarse pointer the native input behind the box grows to an invisible 44 x 44px square centred on it, so the tap area reaches 44 x 44px while the drawn box keeps its size; a fine pointer keeps the input on the box.

## Props

| Prop              | Type                                 | Required | Default                           | Meaning                                                                                                               |
| ----------------- | ------------------------------------ | -------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `size`            | `CheckboxInputSize`                  | no       | `'md'`                            | The size step (`xs\|sm\|md\|lg\|xl`): box and icon class each. Presets only: a missing step is added to `CheckboxInput.variants.ts` in the SDK. |
| `variant`         | `CheckboxInputVariant`               | no       | `CheckboxInputVariantValue.Solid` | The visual surface style.                                                                                             |
| `tone`            | `ColorTone`                          | no       | `ColorToneValue.Primary`          | The semantic tone palette.                                                                                            |
| `isIndeterminate` | `boolean`                            | no       | `undefined`                       | The tristate visual state — input stays unchecked but renders as a dash with the same checked-state styling.          |
| `modelValue`      | `boolean`                            | no       | `undefined`                       | The checked state, controlled. The `v-model` binding target.                                                          |
| `defaultValue`    | `boolean`                            | no       | `undefined`                       | The initial checked state when uncontrolled.                                                                          |
| `id`              | `string`                             | no       | —                                 | The control's id. Auto-filled from `FormControl` context when omitted.                                                |
| `isDisabled` | `boolean` | no | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`. |
| `disabled` | `boolean` | no | `undefined` | Deprecated alias of `isDisabled`; removed next release. |
| `isRequired` | `boolean` | no | `undefined` | The required state. Falls back to the surrounding field's `isRequired`. |
| `required` | `boolean` | no | `undefined` | Deprecated alias of `isRequired`; removed next release. |
| `isSkeleton` | `boolean` | no | `undefined` | Keeps the box's size, radius and border width as the placeholder, hides the tick, sets `inert`. Defaults to the nearest `DataRegion` first load. |

## Emits

| Event               | Signature                                  | Meaning                                                            |
| ------------------- | ------------------------------------------ | ------------------------------------------------------------------ |
| `update:modelValue` | `'update:modelValue': [checked: boolean];` | Fires when the user ticks or unticks the box — the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el: input }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Forms.contract.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Field disabled/read-only state is checked at mutation boundaries, including synthetic events. Read-only prevents edits without discarding the current value. Where a named hidden mirror is provided, it forwards `form`, omits disabled values and retains read-only values. Localizable default labels follow LocaleProvider while explicit caller text takes precedence.
