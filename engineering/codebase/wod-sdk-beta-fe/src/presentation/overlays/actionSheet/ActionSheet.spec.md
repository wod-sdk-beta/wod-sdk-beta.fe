# ActionSheet

Renders a bottom drawer of stacked action rows with a separate row that cancels.

Source: [ActionSheet.vue](ActionSheet.vue).

Public import: `import { ActionSheet } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- The open state follows `useOpenState`: `open` / `update:open` when controlled, else seeded once by `defaultOpen`. A controlled root only requests a change.
- Attributes and `class` reach the panel, which is a bottom `Drawer`.

## Behavior

- Picking an `ActionSheetAction` fires its `select` once, then closes the sheet; `ActionSheetCancel` only closes it.
- The dialog is named by `title` and described by `description`; a sheet without a title takes an `aria-label`.
- Regression: `tests/unit/presentation/overlays/SheetsAndHoverCard.dom.test.ts`.

## Props

| Prop          | Type      | Required | Default | Meaning                                                                                |
| ------------- | --------- | -------- | ------- | -------------------------------------------------------------------------------------- |
| `open`        | `boolean` | no       | —       | The open state, controlled.                                                            |
| `defaultOpen` | `boolean` | no       | `false` | The initial open state when uncontrolled.                                              |
| `title`       | `string`  | no       | —       | The heading above the rows; it names the sheet. The `title` slot is the rich override. |
| `description` | `string`  | no       | —       | The line under the heading. The `description` slot is the rich override.               |

## Emits

| Event         | Payload           | Meaning                                                   |
| ------------- | ----------------- | --------------------------------------------------------- |
| `update:open` | `[open: boolean]` | Fires when the sheet opens or closes, for `v-model:open`. |

## Slots

| Slot          | Signature                 | Meaning                                                |
| ------------- | ------------------------- | ------------------------------------------------------ |
| `default`     | `default(): unknown`      | The rows: `ActionSheetAction` and `ActionSheetCancel`. |
| `title`       | `title?(): unknown`       | The rich override for the `title` prop.                |
| `description` | `description?(): unknown` | The rich override for the `description` prop.          |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
