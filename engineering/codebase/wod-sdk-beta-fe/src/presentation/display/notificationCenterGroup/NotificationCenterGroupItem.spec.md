# NotificationCenterGroupItem

Renders one notification row — icon, title, description, timestamp, and an unread dot.

Source: [NotificationCenterGroupItem.vue](NotificationCenterGroupItem.vue).

Public import: `import { NotificationCenterGroupItem } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- `isUnread` renders a leading dot (a `Highlight` fill in forced colors) and visually hidden "Unread" text.
- An explicit `severity` supplies its glyph unless an icon is supplied. A bound `@delete` renders an accessible icon-only Delete control; omission hides it. A bound `@select` makes the row interactive and a bound `@close` renders the hover Dismiss button.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- An interactive row holds one more `button`, the size of the row and behind its content, so a screen reader meets it
  beside the actions, Delete and Dismiss, never around them. The title names it; the unread text, the timestamp and the
  description describe it. The root itself takes no focus.
- A click anywhere on the row emits `select`, except on a link, button or field inside it or when a handler prevented it.

## Props

| Prop          | Type         | Required | Default | Meaning                                                                                           |
| ------------- | ------------ | -------- | ------- | ------------------------------------------------------------------------------------------------- |
| `severity`    | `Severity`   | no       | —       | Supplies a leading severity glyph.                                                                |
| `icon`        | `IconAdapter` | no      | —       | The leading icon, drawn at 16px. An avatar or other rich content goes through the `icon` slot.    |
| `title`       | `string`     | no       | —       | The primary title. Rich content → the `title` slot. Supply this or the slot.                      |
| `description` | `string`     | no       | —       | The body / description. Rich content → the `description` slot.                                    |
| `timestamp`   | `string`     | no       | —       | The timestamp / relative time label. Rich content → the `timestamp` slot.                         |
| `isUnread`    | `boolean`    | no       | —       | The unread flag: bold title, leading dot and visually hidden "Unread" text.                       |

## Emits

| Event | Payload | Meaning |
| --- | --- | --- |
| `select` | none | Fires when the row is activated by click, Enter or Space; a bound `@select` makes the row interactive. |
| `close` | none | Fires when the Dismiss button is pressed; the button renders on hover only while `@close` is bound. |
| `delete` | none | Fires when the delete button is pressed; the button renders only while `@delete` is bound. |

## Slots

| Slot          | Signature                  | Meaning                                                                           |
| ------------- | -------------------------- | --------------------------------------------------------------------------------- |
| `icon`        | `icon?(): unknown;`        | The leading icon. Falls back to the `icon` prop.                                  |
| `title`       | `title?(): unknown;`       | The title line. Falls back to the `title` prop.                                   |
| `timestamp`   | `timestamp?(): unknown;`   | The right-aligned timestamp. Falls back to the `timestamp` prop.                  |
| `description` | `description?(): unknown;` | The body text under the title. Falls back to the `description` prop.              |
| `progress`    | `progress?(): unknown;`    | The running-progress indicator under the description. Omitting it drops the band. |
| `actions`     | `actions?(): unknown;`     | The action row under the description. Omitting it drops the row.                  |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
