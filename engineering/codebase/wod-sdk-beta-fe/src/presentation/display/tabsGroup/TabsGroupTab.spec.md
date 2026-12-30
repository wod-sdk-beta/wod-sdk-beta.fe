# TabsGroupTab

Renders one tab, a button or a link; the selected tab is the roving tab stop, per APG.

Source: [TabsGroupTab.vue](TabsGroupTab.vue).

Public import: `import { TabsGroupTab } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Mount within the owner supplying `useTabsContext`, `useRovingFocusItem`; a compound part is not an independent root.
- Under `asChild` the slot's one element, such as a router link, is the tab; it carries no `type` or `disabled`,
  and a disabled one has `aria-disabled` and ignores clicks.
- A link tab is selected by a plain click or by Space, never on focus, under either activation mode. A click that
  opens the link elsewhere (a modifier, another button, `target="_blank"`) leaves the selection alone.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Inside a skeleton `TabsGroup` or a `DataRegion` first load, the tab keeps its box, draws its label as a bar, hides
  the active underline and is `inert`.
- A tab is 38px high (36px in a vertical list) under a fine pointer and at least 44px high under a coarse one
  (`pointer-coarse:min-h-11`), its label centred; a tab narrower than 44px takes the tap across an invisible hit area
  at least 44px wide (`CoarseHitArea`), so its label keeps its place.
- One press asks once: under automatic activation the focus of a press already asks for the tab, so its click does not
  repeat the question to an owner that declined.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `value` | `string` | yes | — | The value this tab selects — pairs it with the `TabsGroupPanel` of the same value. |
| `isDisabled` | `boolean` | no | `false` | The disabled state. Default `false`. |
| `asChild` | `boolean` | no | `false` | Whether the slot child renders as the tab in place of a `<button>`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The tab label; under `asChild`, the one element that becomes the tab. |

## Exposed handle

`{ el: HTMLElement | null }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
