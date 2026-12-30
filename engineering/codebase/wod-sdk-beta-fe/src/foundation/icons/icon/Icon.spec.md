# Icon

Source: [Icon.vue](Icon.vue). Exported from `foundation/icons`.

Renders the caller's `IconAdapter` component. Required `icon` accepts a Vue component with SVG attributes and an optional numeric `size`; `size` defaults to 20 pixels. Ordinary SVG attributes fall through to the rendered adapter. The adapter must forward those attributes to its SVG root.

An absent `aria-label` makes the icon decorative (`aria-hidden=true`). A supplied label sets `role=img` and removes that derived hidden state. The SVG is not independently focusable. A decorative icon inside a labelled action should inherit the action's meaning instead of repeating its label. `IconProps`, `IconAdapter` and `IconAdapterProps` remain public types.

Existing verification: `tests/unit/foundation/icons/Icons.dom.test.ts` and `Icons.ssr.test.ts` render the public export with a real Lucide adapter. These are mount/render checks, not a full screen-reader behavior claim.

## Stroke

- Icons draw one stroke, `--icon-stroke` (default `1.5px`, declared in `src/index.css`), with absolute width: the same pixel line at 12, 16, 20 or 24 pixels, and at any size a class sets.
- Never pass `stroke-width` to an icon. `IconProps` omits it and `Icon` drops a caller's, so one `--icon-stroke` set on `:root` or on a subtree retunes every icon in it.
- Products render icons only through `Icon` (developer, 2026-11-30).
- Mechanism: `Icon` hands the adapter lucide's `absoluteStrokeWidth` with a `1.5` fallback for a page without the stylesheet, and marks the svg `data-icon`. The base-layer rule on `svg.lucide` and `svg[data-icon]` sets `stroke-width: var(--icon-stroke)`, and `vector-effect: non-scaling-stroke` on the shapes keeps the 24-unit viewBox from scaling the line. A lucide component rendered without `Icon` takes the same rule; a hand-drawn glyph that is an icon sets `data-icon` on its svg and no width.
- A chart line, ring, arc, dial or ink line is not an icon: it draws its own width and is listed with its reason in `tests/unit/foundation/icons/IconStroke.test.ts`, which also fails on any other file under `src/` that sets a stroke width.
- Verification: `IconStroke.dom.test.ts` (one rendered width at 12, 16, 20 and 24 pixels) and `IconStroke.test.ts` (the token, the rule, the allowlist).

## Native attributes

SVG attributes are part of the public component type and remain runtime fallthrough attributes.
Native `class` overrides merge through the shared class engine. An explicit `aria-label` supplies
the accessible name; unnamed icons remain decorative.

## Notes on `Icon.vue`

The pixel size handed to the adapter. `number` only, NOT `number | string`.

Component props are contravariant: an adapter satisfies this type only if it accepts every
prop declared here. `lucide-vue-next` types its own `size` as `number`, so widening this to
`number | string` — as the React original did, where the looser `SVGProps` made it moot —
makes every lucide icon unassignable to `IconAdapter` and forces an `as unknown as` cast at
each import site. Narrow is the fix; a CSS-unit size belongs on `class`, not on this prop.
