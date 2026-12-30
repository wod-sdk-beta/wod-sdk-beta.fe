# DividerLayout

Renders a thin rule between content — plain on a stated axis, or horizontal with a centred label.

Source: [DividerLayout.vue](DividerLayout.vue).

Public import: `import { DividerLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- A divider is a `role="separator"`. `isDecorative` renders `role="none"` with no `aria-orientation` for a rule that only adds rhythm (it replaces the removed decorative-by-default separator component).
- A labelled separator takes `label` as its accessible name, since a separator hides its content from assistive
  technology; the caller's `aria-label` wins, and a decorative rule has none.
- A vertical rule draws its line at the start of its box.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

`DividerLayoutProps` is one of two shapes: a plain rule, which states its axis, or a labelled one, which is horizontal.

| Prop           | Type               | Required      | Default | Meaning                                                                      |
| -------------- | ------------------ | ------------- | ------- | ---------------------------------------------------------------------------- |
| `orientation`  | `Orientation`      | plain rule    | —       | The axis of the line itself: `vertical` stands between side-by-side content. |
| `label`        | `string \| number` | labelled rule | —       | The text centered on the rule.                                               |
| `isDecorative` | `boolean`          | no            | `false` | Whether the rule is unannounced (`role="none"`) instead of a `separator`.    |

## Emits

None declared.

## Slots

| Slot    | Signature           | Meaning                                                                              |
| ------- | ------------------- | ------------------------------------------------------------------------------------ |
| `label` | `label?(): unknown` | Richer content in place of the `label` text; the prop still picks the labelled rule. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
