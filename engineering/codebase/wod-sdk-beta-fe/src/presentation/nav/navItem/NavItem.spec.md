# NavItem

Renders one navigation destination: a row of a sidebar, a label of a top bar or a pill in a strip.

Source: [NavItem.vue](NavItem.vue).

Public import: `import { NavItem, NavItemVariant } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- A `row` item inside a horizontal `Navbar` sizes to its label and never wraps; elsewhere (a rail, a sidebar, a drawer) it fills the row.
- A `pill` sizes to its label everywhere: a rounded border on the card fill, tinted and borderless while active. Under
  a coarse pointer an invisible hit area centred on it reaches 44 x 44px (`CoarseHitArea`), so it keeps its size.
- `isActive` sets `aria-current="page"` and `data-active`.
- `icon` draws the leading icon at the size's own step: 12, 14, 16, 18 and 20px from `xs` to `xl`. The `icon` slot
  replaces it.
- An `href` with an unsafe scheme (`javascript:`) is not written to the page.
- `asChild` merges the item's classes and state onto the slotted router link, which keeps its own address. Attributes and `class` land on the link.

## Props

Inherited contracts: `extends /* @vue-ignore */ NativeAnchorAttributes` -- anchor attributes such as `target`,
`rel` and `download` reach the `<a>`.

| Prop       | Type             | Required | Default     | Meaning                                               |
| ---------- | ---------------- | -------- | ----------- | ----------------------------------------------------- |
| `asChild`  | `boolean`        | no       | `false`     | Renders the slotted router link in place of an `<a>`. |
| `isActive` | `boolean`        | no       | `undefined` | Marks the current place.                              |
| `size`     | `Size`           | no       | `md`        | The size.                                             |
| `variant`  | `NavItemVariant` | no       | `row`       | The form: `row`, or `pill` as wide as its label.      |
| `icon`     | `IconAdapter`    | no       | —           | The leading icon, drawn at the size's step.           |

## Emits

None declared.

## Slots

| Slot       | Signature               | Meaning                                                |
| ---------- | ----------------------- | ------------------------------------------------------ |
| `default`  | `default(): unknown;`   | The label, or the router link under `asChild`.         |
| `icon`     | `icon?(): unknown;`     | The leading icon, in place of the `icon` prop.         |
| `trailing` | `trailing?(): unknown;` | The trailing content, usually a count or a status dot. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts).
- Focused tests: [NavItem.dom.test.ts](../../../../tests/unit/presentation/nav/NavItem.dom.test.ts): the row, the pill and the icon · [Nav.a11y.dom.test.ts](../../../../tests/unit/presentation/nav/Nav.a11y.dom.test.ts): the current place · [ShellNavigation.dom.test.ts](../../../../tests/unit/presentation/layout/ShellNavigation.dom.test.ts): the item in a top bar and a rail.
