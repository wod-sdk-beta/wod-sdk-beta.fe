# PricingCard

Renders a pricing tier: title, price baseline, description, checked feature list, bottom-pinned CTA.

Source: [PricingCard.vue](PricingCard.vue).

Public import: `import { PricingCard } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The features are a `role="list"`; two features may share the same text.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `title` | `string \| number` | yes | — | The tier name, such as "Pro". Rich content goes through the `title` slot. |
| `price` | `string \| number` | yes | — | The headline price, such as "$9". |
| `cadence` | `string \| number` | no | `undefined` | The billing cadence beside the price, such as "/mo". |
| `description` | `string \| number` | no | `undefined` | The positioning line below the price. |
| `features` | `ReadonlyArray<string \| number>` | yes | — | The feature bullets, each with a leading check; the `feature` slot overrides a row's copy. |
| `isFeatured` | `boolean` | no | `undefined` | Highlights the tier with a primary border, a shadow and a badge. |
| `badgeLabel` | `string \| number` | no | `'Most popular'` | The badge copy of a featured tier. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `title` | `title(): unknown;` | The tier name — overrides the `title` prop's rendering. |
| `price` | `price(): unknown;` | The headline price — overrides the `price` prop's rendering. |
| `cadence` | `cadence(): unknown;` | The billing cadence — overrides the `cadence` prop's rendering. |
| `description` | `description(): unknown;` | The positioning line — overrides the `description` prop's rendering. |
| `badgeLabel` | `badgeLabel(): unknown;` | The featured badge label — overrides the `badgeLabel` prop's rendering. |
| `feature` | `feature(props: { feature: string \| number; index: number }): unknown;` | One feature bullet — overrides the row body (the leading `Check` stays). |
| `default` | `default(): unknown;` | The CTA pinned to the bottom — pass a `Button`. |

## Exposed handle

`{ el: HTMLElement | null }` targets the inner Card root, not its component instance. Read after mount; the handle is null before mount and after the child unmounts. It is suitable for native focus, measurement and scrolling; it does not expose child implementation methods.

## Verification

- Focused tests: [TimelineAndTiles.dom.test.ts](../../../../tests/unit/presentation/display/TimelineAndTiles.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
