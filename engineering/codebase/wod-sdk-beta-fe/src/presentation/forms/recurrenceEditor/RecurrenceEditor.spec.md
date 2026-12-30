# RecurrenceEditor

Renders the form of a repeating schedule: frequency, interval, days and end, with the next dates it lands on.

Source: [RecurrenceEditor.vue](RecurrenceEditor.vue).

Public import: `import { RecurrenceEditor } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is controlled through `v-model` or seeded once by its default. Only the reader's own edits emit.
- A monthly rule skips the months without its day, and never moves to their last day: day 31 lands on Jan 31, Mar 31, May 31 (RFC 5545). A yearly rule on 29 February lands in leap years only.
- Every period is counted from `from`, not from the date before, and its weeks start on Monday. The preview lists only dates the rule lands on, written in the language of the page.
- The day buttons and the calendar follow the locale's week, Sunday first in `en` and Monday first in `ru` and `uz`; `weekStartsOn` sets another start.
- A number box may stand empty while the reader types; leaving it puts the rule's number back.
- Switching to Monthly writes `byMonthDay`, so the submitted rule says which day the preview shows.
- With a `name` the form submits the rule as `RRULE` text, and nothing else: the radios of the end stay out of the form.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included. Read-only keeps the value submitted.
- A form reset asks for the first value again, once, through the outermost owner; a cancelled reset changes nothing.
- Inside a `Field` the root is the group its label names; the inner controls take only the locks.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                                                  | Touch change                                                                      | Kind           |
| -------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------- |
| fields and the frequency `<select>` (`InputStyles` `sm`) | 32px → at least 44px tall, text centred                                           | visible height |
| field and `<select>` text                                | → 16px (`pointer-coarse:text-base`), so iOS never zooms the page into it on focus | text size      |

## Props

| Prop           | Type                 | Required | Default         | Meaning                                                                                                        |
| -------------- | -------------------- | -------- | --------------- | -------------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `RecurrenceRule`     | no       | —               | The rule, controlled. The `v-model` binding target.                                                            |
| `defaultValue` | `RecurrenceRule`     | no       | —               | The initial rule when uncontrolled. Default every Monday.                                                      |
| `from`         | `Temporal.PlainDate` | no       | `() => today()` | The anchor date the rule is counted from. Default today.                                                       |
| `previewCount` | `number`             | no       | `5`             | How many occurrences the preview lists. Default `5`.                                                           |
| `weekStartsOn` | `Weekday`            | no       | —               | The first weekday of the day buttons and the calendar. Default the locale's: Sunday for `en`, Monday for `ru`. |
| `isDisabled`   | `boolean`            | no       | —               | The disabled state. Falls back to the surrounding field's `isDisabled`.                                        |
| `isReadOnly`   | `boolean`            | no       | —               | Keeps the rule but blocks changes. Falls back to the surrounding field's `isReadOnly`.                         |
| `name`         | `string`             | no       | —               | The name the form submits the `RRULE:` line under.                                                             |
| `id`           | `string`             | no       | —               | The editor's id. Default the surrounding field's.                                                              |

## Emits

| Event               | Payload                  | Meaning                                                                                 |
| ------------------- | ------------------------ | --------------------------------------------------------------------------------------- |
| `update:modelValue` | `[rule: RecurrenceRule]` | Fires when the reader changes the frequency, interval, days or end. The `v-model` half. |

## Slots

None declared.

## Parts

`RecurrenceExtensions` holds the logic without a component: `toRrule(rule)` and `occurrences(rule, from, count)`.

## Exposed handle

`{ el }`: the rendered root.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [RecurrenceEditor.dom.test.ts](../../../../tests/unit/presentation/forms/RecurrenceEditor.dom.test.ts), [RecurrenceExtensions.dom.test.ts](../../../../tests/unit/presentation/forms/RecurrenceExtensions.dom.test.ts) (dates and text), [Editors.browser.test.ts](../../../../tests/unit/presentation/forms/Editors.browser.test.ts) (what the form submits).
