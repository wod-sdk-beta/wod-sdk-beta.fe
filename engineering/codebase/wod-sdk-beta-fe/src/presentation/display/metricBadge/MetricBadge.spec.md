# MetricBadge

Renders an inline-flex label-value pill with a tone-tinted leading icon and an uppercase label.

Source: [MetricBadge.vue](MetricBadge.vue).

Public import: `import { MetricBadge } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Distinct from `StatCard` (a large KPI tile), `DescriptionGroup` (label and value rows) and `Status` (dot and text).
- The tone colours the value as well as the icon, so it still reads without one; the classes use the soft-foreground tokens.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `label` | `string \| number` | yes | — | The uppercase mini-label after the icon; the `label` slot is the rich override. |
| `value` | `string \| number` | yes | — | The value after the label, in tabular figures; the `value` slot is the rich override. |
| `icon` | `IconAdapter` | no | `undefined` | The leading glyph, tinted by `tone`, 10 · 12 · 14px by size; the `icon` slot wins. |
| `tone` | `Severity` | no | `Severity.Neutral` | The tone tinting the icon and the value. |
| `size` | `CompactSize` | no | `Size.Sm` | The visual size, driving the gap and type size. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `icon` | `icon?(): unknown` | The leading icon, tinted by `tone`, in place of the `icon` prop. |
| `label` | `label?(): unknown` | The rich override of the `label` prop. |
| `value` | `value?(): unknown` | The rich override of the `value` prop. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
