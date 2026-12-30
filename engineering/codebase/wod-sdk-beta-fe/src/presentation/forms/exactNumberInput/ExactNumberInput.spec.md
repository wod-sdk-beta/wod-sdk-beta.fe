# ExactNumberInput

Text editing for exact decimal values without native-number conversion.
Public import: `import { ExactNumberInput } from '@wod-sdk-beta/fe/presentation/forms'`.
Source: [ExactNumberInput.vue](ExactNumberInput.vue).

## Model and draft

- `modelValue`/`update:modelValue` owns a committed `ExactNumber | null` value.
- `defaultValue` seeds uncontrolled state once. Controlled ownership follows the shared fixed-mode contract.
- Typing changes a separate text draft. Blur or Enter commits a complete value; Escape discards the draft; with none it passes on, so a dialog around the field can close.
- Empty text commits null. Accepted nonempty text is one JSON numeric token, such as `-12.5` or `1.25e3`.
- Editing uses ASCII digits, dot decimals and optional decimal exponents. Grouping, comma decimals,
  leading plus, surrounding whitespace, `.5`, `1.`, NaN and Infinity do not commit.
- Incomplete/invalid text stays visible over the number held, emits `invalid` once, and sets native custom validity and
  `aria-invalid` until it reads as a number or is empty. Escape, a reset, a lock and a new value from the owner show the
  held number again.
- Such text holds its form back, also a form of the engine through its `Field`; a plain form with `novalidate` sends the
  held number ([useUnreadableText](../UseUnreadableText.spec.md)).
- Native Enter submission is prevented when the current draft fails to commit.
- External model changes replace dirty drafts without emitting user intent; a late answer to an earlier commit does not.
  An equal number written again, as a poll does, changes nothing.
- A controlled caller that declines an update sees its own value in the field again, a task later: the submit of the
  same Enter or click sends what was typed, also over a caller that answers late. A caller that has answered at once
  before is not waited for: the held number is back on the next tick, and is sent.
- IME Enter does not commit until composition finishes. Disabled/readonly controls reject synthetic editing too.
- Locale display formatting belongs to the exact-number formatters; editable wire syntax remains unambiguous.

## Props and events

- Value props: `modelValue?`, `defaultValue?`: `ExactNumber | null`.
- Shared input props: `size`, `border`, `ring`, `id`, `isDisabled`, `isRequired`, `isReadOnly`, `isInvalid`.
- `isInvalid` falls back to the surrounding `Field`; a rejected draft draws the invalid surface either way.
- `invalidMessage?`: native validity text; omitted text resolves from `ExactNumberInput.invalidMessage`.
- `update:modelValue(value)` reports a committed model update, null for empty text.
- `draft-change(text)` reports editable text without claiming numeric validity.
- `invalid(text, failure)` reports the rejected draft and the SDK NumberFailure.

## Native and Field integration

- The native control is `input[type=text]` with `inputmode=decimal`.
- Field id/disabled/readonly/required/descriptive/invalid context is inherited; explicit flags override defaults.
- Native `name`, `form`, autocomplete, placeholder and event attributes forward to the input.
- Caller `aria-describedby` is combined with Field descriptions.
- Native form reset restores the seed through the state owner and clears drafts/validity;
  cancelled resets preserve the draft. Controlled resets respect the caller's resulting value.
- Exposed handle: `{ el, commit, restore }`. `commit()` returns Result; `restore()` discards the current draft.

## Verification

`tests/unit/presentation/forms/ExactNumberInput.dom.test.ts` covers long exact decimals, invalid drafts,
Enter/blur/Escape, clear, external updates, controlled acceptance/rejection, Field attributes,
native resets, IME and translated browser validity text.
