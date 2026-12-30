# Button

Renders a button that runs one command, carrying tone and size variants plus loading and skeleton states.

Source: [Button.vue](Button.vue).

Public import: `import { Button } from '@wod-sdk-beta/fe/presentation/actions';`.

Presets only: the size, shape, tone and variant are the whole look. There is no box, colour or radius override; a missing step is added to `Button.variants.ts` in the SDK, and a brand hue is the theme's `--color-primary` set in the app stylesheet.

A transparent or tinted variant colours its text with `text-{tone}-soft-foreground`; `text-{tone}` is picked for the
solid fill and reads under AA on a page.

## Contract

- Unmount disposes the subscriptions, listeners or timers registered by this implementation.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- A native attribute bound to `undefined` counts as absent, so the button's own `aria-disabled`, `aria-busy`, `tabindex`
  or `data-state` stays.
- Disabled, loading and skeleton states block activation before child or caller handlers, including slotted links.
- The hold runs on `useLongPress`: becoming inactive cancels a pending long press, and a pointer drifting 10px cancels it. Disabled targets leave the tab order; loading targets retain focus.
- A hold counts only with a `long-press` listener, `.once` and `v-on` spellings included; without one it swallows no
  click.
- `icon` draws the leading glyph at the step's size (`ButtonIconSize`: xs 12, sm 14, md 16, lg 18, xl 20); the
  `leading` slot wins over it, and `asChild` draws neither.
- Loading swaps only the leading icon for the spinner and keeps the label; without a leading icon the spinner centers over the transparent label, so the width and the accessible name hold.
- Unavailable keeps the tab stop and sets `aria-disabled`; the activation guard swallows clicks, Enter, Space and
  presses, and an unavailable link does not navigate. Disabled, loading and skeleton states take precedence.
- Unavailable draws a dashed border at reduced opacity; `square` and `circle` shapes add a diagonal slash.
- Every size reaches a 44 x 44px hit area under a coarse pointer through an invisible `::before` centred on the box
  (`CoarseHitArea.Before`), every shape and a short label included, so the box keeps its size and its icon or label
  its place (`## Touch`); a container's `--coarse-hit-gap` caps it so neighbours never share a tap. `lg` and `xl`
  already exceed 44px, so theirs matches the box. The button is `relative` (a caller's position class wins), and the
  `link` variant keeps its text height and takes no hit area.
- The button never clips its own overflow, under either pointer, so the hit area reaches past the box. A single-line
  label (no `isMultiline`) clips inside its own span, which lays out its children as the button does and shrinks with
  it; the button keeps shrinking below its label in a tight row (`min-w-0`, `xs` keeps its 24px floor). Under
  `asChild` the merged element holds its own children, so its label does not clip.
- `unavailableLabel` shows through `Tooltip` and is the accessible description: a hidden copy inside the element,
  referenced by `aria-describedby` and merged with the caller's ids, holds it without hovering.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element | Touch change | Kind |
|---|---|---|
| every size and shape | none: the box keeps its size and its overflow, and takes an invisible hit area of at least 44px, capped by the container's gap | hit area |
| `hover` slot | stays hidden: the default content shows; the hover content shows on hover and keyboard focus only | reveal |
| hover states | each `hover:` colour pairs with the same pressed (`active:`) colour, so a tap shows feedback | state |

## Props

Inherited contracts: `extends /* @vue-ignore */ ButtonAttributes`. These members remain part of the component surface.

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `variant` | `ButtonVariant` | no | — | The visual surface style. |
| `tone` | `ColorTone` | no | — | The semantic tone palette. |
| `shape` | `Shape` | no | — | The button silhouette (default · square · circle · pill; `pill` keeps the text width and rounds the ends fully). |
| `size` | `Size` | no | `md` | The size step (`xs` `sm` `md` `lg` `xl`), each setting the height, padding, type size, corners and gap together. Presets only. |
| `icon` | `IconAdapter` | no | — | The leading glyph, drawn at the step's icon size; the `leading` slot wins over it. |
| `isLoading` | `boolean` | no | `undefined` | The action-loading state — the spinner takes the leading icon's place, the label stays, the button dims, sets aria-busy and blocks clicks. |
| `loadingLabel` | `string` | no | — | The text that replaces the label while loading. Omit it to keep the label. No default — consumer supplies (i18n). |
| `isSkeleton` | `boolean` | no | `undefined` | The content-loading state — keeps size and radius, masks content, pulses under `motion-safe`. Defaults to the nearest `DataRegion` first load. Excludes `isLoading`. |
| `isDisabled` | `boolean` | no | `undefined` | The disabled state — drops focus order and clicks. Inherited from an enclosing `Field`. |
| `isUnavailable` | `boolean` | no | `undefined` | The unavailable state — keeps its tab stop with `aria-disabled`, swallows presses, and draws a dashed, dimmed box; `circle` and `square` shapes add a slash over the icon. Disabled, loading and skeleton states win. |
| `unavailableLabel` | `string` | no | — | The reason shown through `Tooltip` and set as the accessible description while unavailable. Consumer-supplied (i18n). Defining it mounts the tooltip wrapper, so keep it defined while `isUnavailable` toggles. |
| `isFullWidth` | `boolean` | no | `undefined` | The full-width state — stretches to fill container width. |
| `isMultiline` | `boolean` | no | `undefined` | The multi-line state — allows label wrap; default truncates to single line. |
| `asChild` | `boolean` | no | `false` | The as-child flag — renders as the single child element via `Primitive`'s `asChild` merge. |
| `type` | `ButtonType` | no | `ButtonType.Button` | The button type. Default `ButtonType.Button` — NOT browser-default `'submit'`. |
| `longPressDelayMs` | `number` | no | `PressExtensions.longPressDelayMs.default` | The long-press duration (ms). Default 500. An out-of-range value clamps to the bounds (`clampLongPressDelay`) and triggers a dev warning. |
| `throttleMs` | `number` | no | — | The click-throttle window (ms) — first wins; subsequent swallowed via `preventDefault()`. |

## Listeners

| Listener | Type | Meaning |
|---|---|---|
| `onClick` (`@click`) | `(event: MouseEvent) => void` | The native click, typed on the props. It runs after the loading, skeleton, long-press and `throttleMs` gates, so a swallowed click never reaches it. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `press-start` | `'press-start': [event: PressEvent<HTMLButtonElement>];` | Fires when the press begins — pointer-down OR Space/Enter keydown (first event in a gesture). |
| `press-end` | `'press-end': [event: PressEvent<HTMLButtonElement>];` | Fires once per press: on its release, on the pointer or the focus leaving, or on the button turning inactive. |
| `long-press` | `'long-press': [event: PressEvent<HTMLButtonElement>];` | Fires when the pointer is held for `longPressDelayMs`. Suppresses the next click. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The button's own label. Under `asChild`, the single element the button merges onto. |
| `loading` | `loading?(): unknown;` | The indicator shown while loading. Falls back to the built-in `SpinnerGlyph`. |
| `leading` | `leading?(): unknown;` | Rendered before the label, for an icon; it wins over the `icon` prop. |
| `trailing` | `trailing?(): unknown;` | Rendered after the label, for an icon. |
| `hover` | `hover?(): unknown;` | The content swapped in on hover / focus-visible, overlaying the label. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Actions.a11y.dom.test.ts](../../../../tests/unit/presentation/actions/Actions.a11y.dom.test.ts), [Focus.browser.test.ts](../../../../tests/unit/presentation/actions/Focus.browser.test.ts), [GoogleSignInButton.dom.test.ts](../../../../tests/unit/presentation/actions/GoogleSignInButton.dom.test.ts), [ButtonUnavailable.dom.test.ts](../../../../tests/unit/presentation/actions/ButtonUnavailable.dom.test.ts), [ButtonUnavailable.browser.test.ts](../../../../tests/unit/presentation/actions/ButtonUnavailable.browser.test.ts), [EditingBehavior.dom.test.ts](../../../../tests/unit/presentation/forms/EditingBehavior.dom.test.ts), [ButtonIcon.dom.test.ts](../../../../tests/unit/presentation/actions/ButtonIcon.dom.test.ts), [ButtonLongPress.dom.test.ts](../../../../tests/unit/presentation/actions/ButtonLongPress.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

A pointer leaving the action ends its owned press, because release may target another element. A keyboard press ends when
focus leaves before the key is released, and any press ends when the button turns inactive under it; both report the event
that opened the press. The caller's `preventDefault()` on a release does not keep a press open.
Secondary pointer buttons and composing keys cannot start presses. A `pointerdown` the consumer's own listener cancels with `preventDefault()` starts no press and arms no long press; a cancel by an ancestor later in the bubble does not. Non-finite long-press delays use the default; a finite one outside the bounds clamps to the nearest bound.
