# Banner

Renders a full-width banner with icon, title, description, and action slots.

Source: [Banner.vue](Banner.vue); the close button is [DismissButton.vue](../DismissButton.vue).

Public import: `import { Banner } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `severity` | `Severity` | no | `info` | The semantic severity palette. |
| `icon` | `IconAdapter` | no | — | The leading icon's component, drawn at 16px. Other content → the `icon` slot. |
| `showSeverityIcon` | `boolean` | no | `false` | Draws the severity's own glyph when no `icon` is given; `neutral` has none. |
| `title` | `string` | no | — | The bold heading line. Rich content → the `title` slot. |
| `description` | `string` | no | — | The body text beside the title. Rich content → the `description` slot. |
| `closeLabel` | `string` | no | `'Dismiss'` | The accessible label for the close button. Default `"Dismiss"`. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `close` | `close: [];` | Fires when the close button is activated; without a listener the button is not drawn, also one bound or dropped later. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The extra content beside the description. |
| `icon` | `icon?(): unknown;` | The leading icon. Falls back to the `icon` prop. |
| `title` | `title?(): unknown;` | The heading line. Falls back to the `title` prop. |
| `description` | `description?(): unknown;` | The body text beside the title. Falls back to the `description` prop. |
| `actions` | `actions?(): unknown;` | The action row. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Behavior

- The role comes from `BannerSimple` (`danger` is `alert`, the rest `status`). With `@close` the close button keeps its 28px look and gains a 44px hit area on a coarse pointer.
