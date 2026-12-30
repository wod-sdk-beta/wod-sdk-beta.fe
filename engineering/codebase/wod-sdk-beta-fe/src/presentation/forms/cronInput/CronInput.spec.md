# CronInput

Renders an input for a five-field cron expression with a live reading, in words, of when it fires.

Source: [CronInput.vue](CronInput.vue).

Public import: `import { CronInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is controlled through `v-model` or seeded once by its default. Only the reader's own edits emit.
- Five POSIX fields; each takes a list of `*`, `N` and `N-M`, the first and the last with a step: `*/S`, `N-M/S`. The month and weekday fields take `JAN`–`DEC` and `SUN`–`SAT` in any case; the weekday field accepts 0–7, where 0 and 7 are Sunday. `N/S` is invalid.
- The preview names common shapes (every minute or hour, every N minutes or hours, daily at a time, at a time on listed or ranged weekdays) and otherwise describes each constrained field. A day of the month and a weekday set together fire on either.
- The preview follows the language of the page, describes the input, and reads left to right with it in every page.
- A malformed expression marks the input invalid; an empty one does not, since that is `isRequired`'s call, and it shows no preview.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included. Read-only keeps the value submitted.
- A form reset asks for the first value again, once, through the outermost owner; a cancelled reset changes nothing.

## Props

| Prop           | Type        | Required | Default       | Meaning                                                                                              |
| -------------- | ----------- | -------- | ------------- | ---------------------------------------------------------------------------------------------------- |
| `modelValue`   | `string`    | no       | —             | The cron expression, controlled. The `v-model` binding target.                                       |
| `defaultValue` | `string`    | no       | —             | The initial expression when uncontrolled. Default every 5 minutes.                                   |
| `placeholder`  | `string`    | no       | `'* * * * *'` | The text of an empty input. Default `* * * * *`.                                                     |
| `size`         | `InputSize` | no       | —             | The control size. Default `md`.                                                                      |
| `showPreview`  | `boolean`   | no       | `true`        | Whether the reading of the expression renders under the input. Default `true`.                       |
| `isInvalid`    | `boolean`   | no       | —             | The invalid state, beside a malformed expression. Falls back to the surrounding field's `isInvalid`. |
| `isDisabled`   | `boolean`   | no       | —             | The disabled state. Falls back to the surrounding field's `isDisabled`.                              |
| `isReadOnly`   | `boolean`   | no       | —             | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`.              |
| `isRequired`   | `boolean`   | no       | —             | The required state. Falls back to the surrounding field's `isRequired`.                              |
| `name`         | `string`    | no       | —             | The name the form submits the expression under.                                                      |
| `id`           | `string`    | no       | —             | The input's id. Default the surrounding field's.                                                     |

## Emits

| Event               | Payload           | Meaning                                                         |
| ------------------- | ----------------- | --------------------------------------------------------------- |
| `update:modelValue` | `[value: string]` | Fires when the reader edits the expression. The `v-model` half. |

## Slots

None declared.

## Parts

`CronExtensions.describe(expression, locale)` returns the preview's `text` and whether the expression `isValid`.

A step counts in the form of its number: `CronInput.{unit}Step`, `…StepOne` or `…StepFew` (`каждые 5 минут`, `каждую 21 минуту`, `каждые 2 минуты`); a step of one reads `CronInput.{unit}Every`.

## Exposed handle

`{ el }`: the rendered `<input>`.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [CronInput.dom.test.ts](../../../../tests/unit/presentation/forms/CronInput.dom.test.ts), [ReadOnlyState.browser.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyState.browser.test.ts) (read-only look).
