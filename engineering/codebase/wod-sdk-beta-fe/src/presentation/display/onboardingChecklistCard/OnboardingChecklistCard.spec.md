# OnboardingChecklistCard

Renders an onboarding card — title, progress meter, and the checklist rows in its default slot.

Source: [OnboardingChecklistCard.vue](OnboardingChecklistCard.vue).

Public import: `import { OnboardingChecklistCard } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- The card is a `CollapsibleGroup`: its header is the trigger, with `aria-expanded` and `aria-controls`.
- The list stays mounted while closed, so its tasks keep counting; it is inert and `aria-hidden` there.
- `useOnboardingChecklist()` reads and sets the open state from inside the card.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- `useOnboardingChecklist()` and its types live in `OnboardingChecklistCardContext.ts` and throw outside the card.
- The progress line reads `OnboardingChecklistCard.progressOne`, `.progress` or `.progressFew` (`{done}`, `{total}`),
  by the [plural form](../../../foundation/i18n/Languages.spec.md) of the number of all tasks.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `title` | `string` | no | `'Get started'` | The card heading. Rich content → the `title` slot. |
| `defaultOpen` | `boolean` | no | `true` | Whether the list starts open. |
| `canDismissOnComplete` | `boolean` | no | `false` | Whether the card removes itself once every task is done. |
| `dismissDelayMs` | `number` | no | `2000` | The delay in milliseconds between the last task and the dismissal. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `close` | `close: [];` | Fires when the card dismisses itself, `dismissDelayMs` after the reader completes the last task. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The `OnboardingChecklistCardTask` rows driving the progress meter. |
| `title` | `title?(): unknown;` | The card heading. Falls back to the `title` prop. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
