# MetaInlineItem

Renders one item of a meta line behind its icon — an event's dates, a post's age — with an optional fuller phrase for
screen readers and a tone.

Source: [MetaInlineItem.vue](MetaInlineItem.vue).

Public import: `import { MetaInlineItem, MetaInlineItemTone } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- A `span` (`inline-flex`, `gap-1`): the icon, then the visible text. The icon is the `icon` slot or the `icon` prop;
  where there is neither, the `leading` slot takes its place. Both are decorative and hidden from assistive technology
  (`aria-hidden`); the item's meaning is in its text or its `label`.
- `label` is the phrase assistive technology reads as the item's text — `posted 3 days ago` behind a visible
  `3 days`. It renders visually hidden, and the visible text turns `aria-hidden`, so the item is read once. Without
  `label` the visible text is read.
- `tone` colours the icon and the text and stamps `data-tone`: `default` keeps the surrounding colour, `success` is
  `text-success-soft-foreground` (a live, positive state), `muted` is `text-muted-foreground` (a past or inactive
  one). Both tokens hold AA on page surfaces and, through the `dark` class, on a `MediaCard` panel. A tone that carries
  meaning repeats it in `label` (`ongoing`, `finished`), since colour alone does not reach every reader.
- The item keeps one line. It may shrink in its row (`min-w-0`): the text cuts with an ellipsis and the icon stays at
  its size; add `shrink-0` to an item that must stay whole.
- It lays out inside any inline row; `MetaInlineText` is the usual one, the items in its default slot.
- Automatic attribute inheritance is disabled; attributes and `class` reach the root.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `label` | `string` | no | — | The phrase assistive technology reads in place of the visible text. |
| `icon` | `IconAdapter` | no | `undefined` | The leading glyph, drawn at 14px; the `icon` slot wins. |
| `tone` | `MetaInlineItemTone` | no | `MetaInlineItemTone.Default` | The colour of the icon and text: `default` · `success` · `muted`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `icon` | `icon?(): unknown` | The leading icon; decorative. |
| `leading` | `leading?(): unknown` | A leading adornment other than an icon, drawn where there is none; decorative. |
| `default` | `default?(): unknown` | The visible text, hidden from assistive technology when `label` is set. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

```vue
<MetaInlineText :gap="Gap.Step3" class="text-xs text-muted-foreground">
  <MetaInlineItem :icon="CalendarRange" :tone="MetaInlineItemTone.Success" label="21 to 23 November, ongoing">
    21–23 Nov
  </MetaInlineItem>
  <MetaInlineItem :icon="History" label="posted 3 days ago" class="shrink-0">3 days</MetaInlineItem>
</MetaInlineText>
```

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused tests: [MetaInlineItem.dom.test.ts](../../../../tests/unit/presentation/display/MetaInlineItem.dom.test.ts)
  covers the text assistive technology reads, the hidden icon, the `icon` prop, the `leading` slot and each tone's class.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
