# CharacterCountCallout

Renders the live character count for a limited field, going destructive once `value` passes `max`.

Source: [CharacterCountCallout.vue](CharacterCountCallout.vue).

Public import: `import { CharacterCountCallout } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Near the limit and past it a polite region speaks `CharacterCountCallout.left` or `.over` (`{count} characters left`,
  `{count} characters over the limit`), with `…One` and `…Few` by the number's
  [plural form](../../../foundation/i18n/Languages.spec.md).

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `value` | `number` | yes | — | The current length. |
| `max` | `number` | yes | — | The maximum allowed length (also flips text to destructive when exceeded). |
| `showMax` | `boolean` | no | `true` | Draws `current / max`; `false` draws the current length alone. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
