# InertPill

Renders a non-interactive pill marking a status or category — optionally with a leading icon and a quieter detail
after the label.

Source: [InertPill.vue](InertPill.vue).

Public import: `import { InertPill } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The label is semibold, and the `md` leading icon is 14 px, matching the SCFD console pills.
- Skeleton mode keeps the pill's size, padding and radius and masks its fill and copy; the pill is `aria-hidden` and,
  with `isFocusable`, no tab stop.
- A status pill pairs a leading icon with the label, so the state reads by shape as well as colour; the icon is
  decorative (`aria-hidden`) and the label carries the meaning.
- The inline padding is the same on both sides at every size (`px-2` · `px-2.5` · `px-3`), with or without a leading
  icon. The leading slot (`data-pill-leading`) pulls back 1.5 px (`-ms-[1.5px]`), the side bearing of a lucide glyph,
  so the ink gap before the icon matches the gap after the label within 1 px. A caller's `px-*` class widens both
  sides alike; a leading node with no side bearing sits 1.5 px closer to the edge.
- `isOutlined` draws the border in the tint's colour, `borderStyle` dashes or dots any border the pill draws.
- `surface` keeps the card fill and body text — style the leading icon to carry the state's colour; `quiet` mutes the
  text on a transparent fill.
- With a leading icon or a detail the pill keeps one line: the label and the detail truncate, the icon stays.
- The detail (`data-detail`) follows the label in a normal weight with tabular figures — muted on neutral variants,
  the tint's colour on tinted ones.
- `isSpinning` turns the leading icon slowly for a state still in progress and holds it still under reduced motion.
- `tint` and `frost` pick the SDK's two styles, `surface-tint` and `surface-frost` (`src/index.css`), which stand on their
  own and serve any element, not only a pill. `tint` is a light wash and edge over a dark shade, for a pill laid over
  imagery; `frost` is a light fill and edge with no shade, for a pill on an already blurred dark panel. Both draw white
  text and a 1px border, with no blur, in both themes.
- An app tunes the two styles in CSS, as any CSS colour, on `:root` or on any subtree, not with class overrides:

  | Knob | Default |
  |---|---|
  | `--tint-shade` | `shade-40`, black at 40% |
  | `--tint-wash` | `frost-20`, white at 20% |
  | `--tint-edge` | `frost-40`, white at 40% |
  | `--tint-text` | `#fff` |
  | `--frost-fill` | `frost-20`, white at 20% |
  | `--frost-edge` | `frost-40`, white at 40% |
  | `--frost-text` | `#fff` |

  `:root { --tint-shade: rgb(0 0 0 / 60%); }` darkens every tint pill; the same property on a card darkens only the
  pills inside it. The palette steps `frost-N` and `shade-N` behind the defaults follow `--frost-color` and
  `--shade-color`, so one of those on a subtree re-tints the defaults below it.
- `glassSuccess` keeps a dark success tint with light text, its `border-success/50` border and the `md` blur.
- `tint`, `frost` and `glassSuccess` draw their border built in; `isOutlined` on them changes nothing, and
  `borderStyle` still dashes or dots it. The detail keeps the light text.
- `blur` is the backdrop blur, its own axis beside `variant`: a `SurfaceBlur` member (`SurfaceBlur.Md`) adds the SDK's
  `surface-blur-{size}` utility (`src/index.css`), which blurs what is behind the pill by the theme's `--blur-*` step and
  `--blur-saturate`. Absent draws none, and a variant never blurs on its own (`glassSuccess` keeps its own `md` blur).
  An icon-only provider mark over media is `shape="circle"` with `variant="tint"` and `:blur="SurfaceBlur.Md"`; the
  blur reads `--blur-md` on `:root` or any subtree and is off under reduced transparency.
- The root carries `data-variant` with the variant's value, a hook for styles and tests; a `data-variant` the caller passes wins.
- `isShrinkable` lets the pill shrink below its copy in a flex row (`min-w-0 shrink`): the label (`data-pill-label`)
  keeps one line and cuts with an ellipsis, and the leading icon stays at its full size. A row of pills that never
  wraps is `flex flex-nowrap` with the long pills shrinkable. Without it a plain pill keeps its content width.
- The glyph table stays in the app: the app picks each pill's icon and passes it as `icon`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `variant` | `InertPillVariant` | no | `'neutral'` | The color treatment: `neutral` · `primary` · `success` · `warning` · `danger` · `info` · `outline` · `surface` · `quiet` · `tint` · `frost` · `glassSuccess` · `dashed`. |
| `size` | `Size` | no | `'md'` | The size step (`xs` `sm` `md` `lg` `xl`). |
| `isOutlined` | `boolean` | no | `false` | Draws the border in the tint's colour; `tint`, `frost` and `glassSuccess` always draw theirs. |
| `borderStyle` | `InertPillBorderStyle` | no | `'solid'` | The border's line style: `solid` · `dashed` · `dotted`. |
| `detail` | `string \| number` | no | `undefined` | The quieter text after the label, a `0` included; the `detail` slot is the rich override. |
| `icon` | `IconAdapter` | no | `undefined` | The leading glyph, 10 · 12 · 14 · 16 · 16px by size; the `leading` slot wins. |
| `isSpinning` | `boolean` | no | `false` | Turns the leading icon slowly; still under reduced motion. |
| `isSkeleton` | `boolean` | no | `undefined` | Draws the pill as its placeholder; defaults to the nearest `DataRegion` first load. |
| `isShrinkable` | `boolean` | no | `false` | Lets the pill shrink in a flex row; the label cuts with an ellipsis, the leading icon stays. |
| `shape` | `Extract<Shape, 'default' \| 'square' \| 'circle'>` | no | `'default'` | The silhouette: `default` · `square` · `circle`. The two icon-only shapes are as wide as the size step is tall, with no padding or gap; the icon goes in the default slot. |
| `blur` | `SurfaceBlur` | no | `undefined` | The backdrop blur behind the pill: `surface-blur` (the theme's) or `surface-blur-{xs,sm,md,lg,xl,2xl,3xl}`, read by member (`SurfaceBlur.Md`). Absent draws none. |
| `isWrapping` | `boolean` | no | `false` | Wraps long copy onto more lines (`h-auto`, `whitespace-normal`); the size step is the minimum height, and `isShrinkable` has no effect. |
| `isFocusable` | `boolean` | no | `false` | Makes the pill a tab stop (`tabindex="0"`) with the `FocusRing.Default` outline — a pill that is a tooltip's trigger. A `tabindex` the caller passes wins. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The label. |
| `leading` | `leading?(): unknown` | The leading icon, sized per `size` unless the icon sets its own. |
| `detail` | `detail?(): unknown` | The rich override for `detail`. |

```vue
<InertPill :variant="InertPillVariant.Warning" :icon="TriangleAlert" is-outlined detail="v1.4.2">prod</InertPill>
```

Tint pills over imagery; the second shrinks in a row that never wraps:

```vue
<div class="flex min-w-0 flex-nowrap items-center gap-1.5">
  <InertPill :variant="InertPillVariant.Tint" :icon="Calendar">event</InertPill>
  <InertPill :variant="InertPillVariant.GlassSuccess" :icon="Shapes" is-shrinkable>
    contemporary exhibitions and installations
  </InertPill>
</div>
```

An app tunes the tint and frost pills in its stylesheet, with the style knobs and the palette base:

```css
:root {
  --tint-shade: rgb(0 0 0 / 60%);
}
.hero {
  --frost-fill: rgb(255 255 255 / 30%);
  --frost-color: rgb(255 200 120); /* re-tints every `frost-N` step below, the edge default included */
}
```

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [InertPill.dom.test.ts](../../../../tests/unit/presentation/display/InertPill.dom.test.ts) and
  [InertPillShrinkable.browser.test.ts](../../../../tests/unit/presentation/display/InertPillShrinkable.browser.test.ts), which
  puts a shrinkable pill in a 120 px row and reads the ellipsis and the full-width glyph in a real browser.
- [InertPillStyles.browser.test.ts](../../../../tests/unit/presentation/display/InertPillStyles.browser.test.ts),
  [SurfaceStyles.browser.test.ts](../../../../tests/unit/foundation/styles/SurfaceStyles.browser.test.ts) and
  [PaletteSteps.browser.test.ts](../../../../tests/unit/foundation/styles/PaletteSteps.browser.test.ts) compute the tint
  and frost looks, the knob overrides, the palette steps and a dashed border in a real browser.
- [InertPillLeadingBalance.browser.test.ts](../../../../tests/unit/presentation/display/InertPillLeadingBalance.browser.test.ts)
  measures the ink gaps of icon pills per size, variant and icon, and with a caller's `px-2.5`: the icon side and the
  text side differ by at most 1 px, and the icon-to-label gap stays below them.
- [InertPillBlur.dom.test.ts](../../../../tests/unit/presentation/display/InertPillBlur.dom.test.ts) and
  [InertPillBlur.browser.test.ts](../../../../tests/unit/presentation/display/InertPillBlur.browser.test.ts) read the
  utility for every `SurfaceBlur` member and compute the backdrop filter of a circle provider mark in a real browser:
  none by default, the step's radius with `blur`, the tint look unchanged, the `--blur-md` knob of a wrapper followed.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
