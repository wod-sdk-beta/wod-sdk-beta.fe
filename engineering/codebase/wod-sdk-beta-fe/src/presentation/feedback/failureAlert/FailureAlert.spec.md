# FailureAlert

Renders why a request failed, as an alert.

Source: [FailureAlert.vue](FailureAlert.vue).

Public import: `import { FailureAlert } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- A danger `AlertSimple` (role `alert`) holding `ApiFailureExtensions.reason(failure)`: the API's own problem text,
  else the failure's display-safe message. Use it where the API authors its problem text for people.
- Renders nothing without a `failure`, and for a cancelled one: a call the app gave up on is not news.
- A new `failure` object is announced again, even with the same words: the text inside the alert is replaced, the
  alert element stays and focus does not move. The same object passed again changes nothing, so keep one object per
  failure; an object built in the template is announced on every render of the parent.
- It says why, and offers nothing. A failed first load of a region is `DataRegion`'s, which draws the retry; a notice
  that should leave by itself is the feedback bus's; field errors are `FieldErrorCallout`'s.
- Automatic attribute inheritance is disabled; `class` and the other attributes reach the `AlertSimple`.

## Props

| Prop      | Type               | Required | Default | Meaning                                |
| --------- | ------------------ | -------- | ------- | -------------------------------------- |
| `failure` | `AppError \| null` | no       | `null`  | The failure to explain; `ApiFailure`s. |

## Emits

None.

## Slots

None.

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts).
- Focused tests: [FailureAlert.dom.test.ts](../../../../tests/unit/presentation/feedback/FailureAlert.dom.test.ts)
  and, in a browser, [FailureAlert.browser.test.ts](../../../../tests/unit/presentation/feedback/FailureAlert.browser.test.ts).
