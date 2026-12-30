# SpinnerGlyph

Source: [SpinnerGlyph.vue](SpinnerGlyph.vue). Exported from `foundation/icons`; distinct from the presentation feedback `Spinner`.

Renders Lucide `Loader2` with `animate-spin` and a one-em size. A caller's `class` is merged through the shared class
merger, and the other SVG attributes fall through normally. `SpinnerGlyphProps` remains public.

This low-level glyph is decorative (`aria-hidden=true`); its parent owns the pending action's accessible name, busy state and any progress announcement. It does not manage requests, timing or a live region.

Existing verification: `tests/unit/foundation/icons/Icons.dom.test.ts` and `Icons.ssr.test.ts` cover public-export mounting and server rendering.

## Native attributes and motion

Native SVG attributes remain typed fallthrough attributes. A caller's `class` overrides the default size;
reduced-motion styling suppresses rotation while retaining the loading glyph.
