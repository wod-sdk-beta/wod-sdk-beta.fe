# Toast

Renders a toast card — icon, title, description, actions, and a close button.

Source: [Toast.vue](Toast.vue).

Public import: `import { Toast } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- A `@delete` listener renders an icon-only Delete control with `deleteLabel`; without one it is hidden. A `@close`
  listener renders the Close button the same way. A host binds `@delete` only for retained notices. Either button
  appears or leaves when its listener is bound or dropped later, `v-on="{ close: canClose ? close : undefined }"`.
- A non-neutral toast without an `icon` shows its severity's glyph (`SeverityIcons` from `foundation/icons`), coloured with the tone's `-soft-foreground` token, so severity never rests on colour alone. `showSeverityIcon: false` removes it; an `icon` prop (an icon component, drawn at 16px) or the slot replaces it.
- Slot presence is read on every render, so a host that updates a toast in place may add or drop a title, description, action or trailing adornment.
- The `trailing` slot sits between the body and the close button — a countdown or a timestamp.
- Close, Delete and Pin use circular icon buttons. `closeIndicator` draws a decorative ring inside the Close
  button. An explicit `pinned` value shows a toggle whose accessible name stays stable when pressed.
- Those buttons are 24px under either pointer; under a coarse one an invisible 44px square centred on each
  (`pointer-coarse:after:`) takes the tap, so the card keeps its height and the icons their place. The `details`
  toggle and a compact toast's actions keep their box and take an invisible 44px hit area too.
- The `details` slot adds a disclosure. Its scrollable content uses the full card width and stays available
  while the reader interacts with the card. The host may control it with `detailsOpen`.
- `isCompact` reduces vertical spacing and lays out actions beside the text, with wrapping as needed.
  The default card places actions below the text.
- `surface` picks the card material, `ToastSurface.Solid` (default, the opaque popover fill) or `ToastSurface.Glass`.
  Glass sets `data-toast-surface="glass"` and paints `surface-glass-menu`, the `--glass-edge` hairline and
  `--glass-menu-shadow` plus the `--glass-highlight` inset; each falls back to its registered default when a
  theme sets nothing. `prefers-reduced-transparency` returns the opaque fill. A non-neutral severity keeps its
  own border and glyph on glass, so its accent still reads; the card keeps the default radius and width.
- `progress` (`NoticeProgress`: `value`, `max`, `label`) renders a slim bar under the copy and above the
  actions, below the row when compact, with `role="progressbar"`. Omitting `value` (or `NaN`) is indeterminate:
  no `aria-valuenow`, a sliding segment under `motion-safe`, a still partial fill under reduced motion. `max`
  defaults to 1 and a bad one reads as 1; `value` clamps to 0–`max`. The title names the bar (`aria-labelledby`),
  else `progress.label`, else "Progress"; the label also shows as muted text and describes the bar.
  `isCompact` draws a thinner bar. The host decides that a running toast stays up.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element | Touch change | Kind |
|---|---|---|
| close, delete, pin, `details` toggle, compact actions | none: invisible 44px hit areas | hit area |

## Props

| Prop               | Type             | Required | Default                 | Meaning                                                                           |
| ------------------ | ---------------- | -------- | ----------------------- | --------------------------------------------------------------------------------- |
| `severity`         | `Severity`       | no       | —                       | The semantic severity palette.                                                    |
| `icon`             | `IconAdapter`    | no       | —                       | The leading icon's component. Other content → the `icon` slot.                  |
| `title`            | `string`         | no       | —                       | The bold heading line. Rich content → the `title` slot.                           |
| `description`      | `string`         | no       | —                       | The body text below the title. Rich content → the `description` slot.             |
| `isCompact`        | `boolean`        | no       | `false`                 | Use the compact layout for the body and actions.                                  |
| `closeLabel`       | `string`         | no       | `'Dismiss'`             | The accessible label for the close button. Default `"Dismiss"`.                   |
| `deleteLabel`      | `string`         | no       | `'Delete notification'` | Accessible label for the Delete control.                                          |
| `pinned`           | `boolean`        | no       | —                       | Pressed state of the optional pin toggle.                                         |
| `detailsOpen`      | `boolean`        | no       | —                       | Controlled details disclosure.                                                    |
| `pinLabel`         | `string`         | no       | `'Pin notification'`    | Accessible label for the pin toggle.                                              |
| `unpinLabel`       | `string`         | no       | `'Unpin notification'`  | Tooltip when the pin is active.                                                   |
| `showSeverityIcon` | `boolean`        | no       | `true`                  | Shows the severity's own glyph when no `icon` is given; `neutral` has none.       |
| `surface`          | `ToastSurface`   | no       | `'solid'`               | The card material: `'solid'` or `'glass'`.                                        |
| `progress`         | `NoticeProgress` | no       | —                       | A running operation's progress; `{ value?, max?, label? }`.                       |

## Emits

| Event                | Signature          | Meaning                                                                    |
| -------------------- | ------------------ | -------------------------------------------------------------------------- |
| `close`              | `[]`               | The reader closed the card; without a listener no Close button renders.    |
| `delete`             | `[]`               | The reader deleted the notice; without a listener no Delete button renders. |
| `update:pinned`      | `[value: boolean]` | Requests a change to the pin state.                                        |
| `update:detailsOpen` | `[value: boolean]` | Requests a change to the disclosure state.                                 |

## Slots

| Slot             | Signature                     | Meaning                                                              |
| ---------------- | ----------------------------- | -------------------------------------------------------------------- |
| `default`        | `default?(): unknown;`        | The extra content below the description.                             |
| `icon`           | `icon?(): unknown;`           | The leading icon. Falls back to the `icon` prop.                     |
| `title`          | `title?(): unknown;`          | The heading line. Falls back to the `title` prop.                    |
| `description`    | `description?(): unknown;`    | The body text below the title. Falls back to the `description` prop. |
| `actions`        | `actions?(): unknown;`        | The action row.                                                      |
| `details`        | `details?(): unknown;`        | Content for the optional disclosure.                                 |
| `trailing`       | `trailing?(): unknown;`       | The adornment beside the close button — a countdown, a timestamp.    |
| `closeIndicator` | `closeIndicator?(): unknown;` | Decorative content around the close glyph.                           |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
