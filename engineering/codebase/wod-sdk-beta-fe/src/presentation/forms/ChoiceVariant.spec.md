# ChoiceVariant

The surfaces a two-state control draws: the `ButtonVariant` members that have an off and an on look.

Source: [ChoiceVariant.ts](ChoiceVariant.ts). Exported from `checkboxInput` and `toggleInput`.

- A type over `ButtonVariant`, not an enum of its own: callers write `ButtonVariant.Outline`, imported from
  `@wod-sdk-beta/fe/presentation/actions`.
- `CheckboxInput` and `ToggleInput` take it as `variant`, `ToggleGroup` as `itemVariant`. The recipe of each is locked to
  it at compile time.
