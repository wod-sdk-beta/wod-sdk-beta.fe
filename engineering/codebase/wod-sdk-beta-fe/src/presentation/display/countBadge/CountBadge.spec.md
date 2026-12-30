# CountBadge

Renders a numeric count badge showing `value` or `{max}+` past the cap, hidden at zero by default.

Source: [CountBadge.vue](CountBadge.vue).

Public import: `import { CountBadge } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `value` | `number` | yes | — | The count. |
| `max` | `number` | no | `99` | The cap: a higher count shows as `{max}+`. |
| `showZero` | `boolean` | no | `false` | Shows the badge while the count is zero. |
| `variant` | `InertPillVariant` | no | `InertPillVariant.Danger` | The color treatment. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
