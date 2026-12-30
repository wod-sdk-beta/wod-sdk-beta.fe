# Color mode ownership

- Each provider owns independent reactive mode state and optional persisted preference.
- Browser root styling is coordinated by document root; server renders perform no DOM writes.
- Descendant providers take precedence over ancestors, including child-first Vue mounting.
- For independent app roots in one document, the latest mounted owner takes precedence.
- Removing an owner reveals the remaining active owner without overwriting its mode.
- Removing the final owner restores the original dark class and color-scheme value and priority.
- Explicit defaults produce the same mode during SSR and the initial client render.
- The choice is stored through a `StorageBroker`, never through `localStorage` directly. The `broker` prop swaps it
  (a memory broker in tests, a namespaced one in an app); the default is the browser's `localStorage` holding the bare
  string (`light`, `dark`, `system`) under `storageKey` (default `wod-color-mode`), the format earlier releases wrote
  and `colorModeScript` reads. A broker you pass stores the mode as JSON, like every `StorageBroker`, so
  `colorModeScript` does not read it.
- When the broker has `subscribe` (the default does, through the `storage` event), a change to the key in another tab is
  adopted the same way mount adopts a stored value: `light` or `dark` set the mode, `system` follows the OS, a removed
  key returns to `defaultMode`. The adopted value is not written back. The subscription ends with the scope.
- `followSystem()` hands the mode back to the OS preference and persists `system`; a stored `system` follows the OS on
  the next load even when `defaultMode` names a fixed mode. `followsSystem` reports which of the two is active.
- `colorModeScript({ storageKey, defaultMode })` returns the pre-paint script for `index.html`: given the provider's
  options it applies the mode the provider will choose — `dark` class and `color-scheme` on `<html>` — before the
  first paint. `ColorModeStorageKey` is the shared default key.

Regression coverage: [broker, other tabs and the default key](../../../../tests/unit/foundation/primitives/ColorModeStorage.dom.test.ts),
[DOM ownership](../../../../tests/unit/foundation/primitives/Ownership.dom.test.ts),
[SSR](../../../../tests/unit/foundation/primitives/ColorMode.ssr.test.ts) and
[the pre-paint script](../../../../tests/unit/foundation/primitives/ColorModeScript.dom.test.ts).

## Notes on `ColorModeScript.ts`

Returns the source of a pre-paint script that applies the remembered colour mode before the first frame, so a
dark app never flashes light. It reads the provider's storage key with the provider's rules: a stored `light` or
`dark` wins; a stored `system`, or nothing with a `system` default, follows the OS; otherwise the default mode.
It toggles `dark` and sets `color-scheme` on `<html>`, exactly as the provider will on mount.

Inline it as a classic `<script>` in `index.html`'s `<head>` (a strict CSP needs its hash), or write it to a static
file served from the same origin. Storage failures leave the page to the provider.
