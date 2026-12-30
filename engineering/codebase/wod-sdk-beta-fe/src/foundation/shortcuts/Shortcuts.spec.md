# Shortcuts

## Notes on `Chord.ts`

The chord model — the pure, DOM-free core of the shortcuts vector. A "chord" is one keystroke combination
(`mod+shift+k`): a main key plus modifier flags. Parsing accepts a terse cross-platform string where `mod`
resolves to ⌘ on Apple and Ctrl elsewhere, so a consumer writes a shortcut once and it feels native on both.
Matching compares a `KeyboardEvent` against a parsed chord; formatting renders it for a `<kbd>` hint. No Vue,
no listeners — `UseHotkeys.ts` binds these to the DOM.

- Name a symbol by the character it types: `?`, not `shift+/`. Whether Shift types it depends on the keyboard, so a
  symbol matches with Shift held or not; letters, digits and named keys need Shift exactly as written.
- Option on a Mac types another character (`˚` for Option and K), so an `alt` chord of a letter or a digit then reads
  the physical key. A key that still types a letter or a digit is matched by that character alone.

## Notes on `UseHotkeys.ts`

The DOM binding layer of the shortcuts vector. `useHotkeys` attaches a keydown/keyup listener (to `window` or
a scoped element) that matches a chord and fires a handler; `useHotkeyMap` binds many chords at once — the
shape a command palette or an editor wants. Every option may be a ref or a getter, so a consumer never has to
re-invoke anything to change one, and both skip typing contexts by default (a bare `k` shouldn't fire while the
user types in an input), while still letting ⌘/Ctrl combos through so `mod+k` works even with a field focused.
The listener is added again only when the target element changes, so it keeps its place among the other listeners;
the chords are read at the key press.
