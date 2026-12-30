# StatCard

Renders a KPI tile — label, big value, optional trend and helper — for dashboard grids.

Source: [StatCard.vue](StatCard.vue).

Public import: `import { StatCard } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- The trend arrow follows the sign of `trend.value`; its colour follows whether that direction is good — a rise
  unless `isLowerBetter`. Zero reads neutral (muted, flat glyph).
- `trend.text` replaces the signed-percentage readout; `trend.label` follows it as a muted caption.
- The helper (prop or slot) renders under the trend; both show together.
- `href` or a bound `@click` makes the tile interactive: the label becomes the link or button, stretched over the whole
  tile, and describes itself with the value, trend and helper. Block content stays outside the control.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `label` | `string \| number` | yes | — | The label above the value. Rich content goes through the `label` slot. |
| `value` | `string \| number` | yes | — | The primary value (large). Rich content goes through the `value` slot. |
| `trend` | `StatCardTrend` | no | — | `{ value, text?, label? }` — the signed change, its readout and caption. |
| `isLowerBetter` | `boolean` | no | `false` | A falling value is the good direction; the trend colours flip. |
| `helper` | `string \| number` | no | — | The supporting text under the trend. Rich content goes through the `helper` slot. |
| `size` | `ControlSize` | no | `'md'` | The visual size. Default `md`. The value renders 30px at `sm` and `md`, 48px at `lg`. |
| `href` | `string` | no | — | Makes the tile a link. A scheme other than http(s), `mailto:` or `tel:` makes no link. |
| `isSkeleton` | `boolean` | no | `undefined` | Keeps the tile's size and draws the label, value, trend and helper as bars; an empty value draws a short bar. Defaults to the nearest `DataRegion` first load. |

## Emits

| Event | Payload | Meaning |
| --- | --- | --- |
| `click` | `(event: MouseEvent)` | Fires when the tile is clicked; a bound `@click` makes the tile a button. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `label` | `label?(): unknown;` | The rich override for the `label` prop. |
| `value` | `value?(): unknown;` | The rich override for the `value` prop. |
| `helper` | `helper?(): unknown;` | The rich override for the `helper` prop. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [StatAndMeter.dom.test.ts](../../../../tests/unit/presentation/display/StatAndMeter.dom.test.ts), [SafeHref.dom.test.ts](../../../../tests/unit/presentation/display/SafeHref.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
