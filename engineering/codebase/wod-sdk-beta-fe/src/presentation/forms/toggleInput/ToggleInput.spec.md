# ToggleInput

Renders a button that stays pressed, such as Bold in a toolbar; use [SwitchInput](../switchInput/SwitchInput.spec.md) for a setting and [CheckboxInput](../checkboxInput/CheckboxInput.spec.md) for a form's yes or no.

Source: [ToggleInput.vue](ToggleInput.vue).

Public import: `import { ToggleInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

- Inside a `Field` (and outside a `ToggleGroup`) the button takes the field's id and `aria-describedby`, and carries `data-invalid` while the field has an error (`aria-invalid` is not allowed on a toggle button; the error text reaches the reader through the description).
- Inside a `ToggleGroup` the toggle takes the group's `size`, `variant` and `tone` unless it sets its own, and is disabled or read-only when either it or the group is.
- An icon-only toggle takes an `aria-label`. With a `title` that says the same, the title alone names it and the content is hidden from assistive technology, or the words would be read twice; `as="div"` keeps both.
- With a `name` it submits like a checkbox: its `value`, or `on` without one, while pressed, and nothing while released or disabled. In a `ToggleGroup` the group submits instead.
- A read-only toggle keeps its state and stays in the tab order: it is not announced as disabled, carries `data-readonly`, shows the default cursor and is described as "Read only" through a [ReadOnlyHint](../ReadOnlyHint.spec.md).

## Props

Inherited contracts: `extends /* @vue-ignore */ ToggleInputAttributes, /* @vue-ignore */ Omit<ToggleInputVariants, 'variant' | 'tone'>`. These members remain part of the component surface.

| Prop           | Type                 | Required | Default                    | Meaning                                                                                                                                    |
| -------------- | -------------------- | -------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `variant`      | `ChoiceVariant`      | no       | group's, else `'ghost'`    | The surface while pressed, by its `ButtonVariant` member: `Ghost`, `Soft`, `Outline`, `Solid`, `Glass` or `GlassSurface`.                  |
| `tone`         | `ColorTone`          | no       | group's, else `'primary'`  | The semantic tone palette.                                                                                                                 |
| `size`         | `Size`               | no       | group's, else the button's | The button's size.                                                                                                                         |
| `isDisabled`   | `boolean`            | no       | `undefined`                | Disables the toggle; so do its group and field.                                                                                            |
| `isLoading`    | `boolean`            | no       | `undefined`                | Shows the button's spinner and refuses presses.                                                                                            |
| `isReadOnly`   | `boolean`            | no       | `undefined`                | Keeps the state and refuses presses; so do its group and field.                                                                            |
| `modelValue`   | `boolean`            | no       | `undefined`                | The controlled pressed state.                                                                                                              |
| `defaultValue` | `boolean`            | no       | `undefined`                | The uncontrolled initial state. Ignored if `modelValue` is set.                                                                            |
| `value`        | `string`             | no       | `on` when submitted        | The identity inside a `ToggleGroup`, keying its selection, and the text a pressed toggle submits.                                          |
| `name`         | `string`             | no       | —                          | The name the form submits a pressed toggle under; in a `ToggleGroup` the group's does.                                                     |
| `title`        | `StateAware<string>` | no       | —                          | The native tooltip: a string, or a function of `{ isPressed }`.                                                                            |
| `as`           | `ToggleInputElement` | no       | `'button'`                 | The render element. `div` (role=button) lets interactive children nest. Default `button`.                                                  |
| `isSkeleton`   | `boolean`            | no       | `undefined`                | Keeps the segment's box, draws its label as a bar, hides the pressed state, sets `inert`. Defaults to the nearest `DataRegion` first load. |

## Emits

| Event               | Signature                                  | Meaning                                                                           |
| ------------------- | ------------------------------------------ | --------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [pressed: boolean];` | Fires when the reader turns the toggle on or off, carrying the new pressed state. |

## Slots

| Slot      | Signature                                          | Meaning                                                                                  |
| --------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `default` | `default(props: { isPressed: boolean }): unknown;` | The button's label — receives `{ isPressed }` so the content can track the toggle state. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Actions.a11y.dom.test.ts](../../../../tests/unit/presentation/actions/Actions.a11y.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Read-only and group inheritance: [ChoiceLocks.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceLocks.dom.test.ts), [ChoiceProps.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceProps.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Disabled, loading and read-only state block keyboard and model changes even when rendering a div or slotted child. A disabled or loading custom root leaves the tab sequence; a read-only one stays in it. Native form reset works for div/as-child roots through a separate reset anchor.
