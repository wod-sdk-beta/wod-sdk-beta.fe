# Press reads

Source: [PressExtensions.ts](PressExtensions.ts). Public import: `@wod-sdk-beta/fe/foundation/dom`.

- `isPlainClick(event)` is true for the left button with no `Meta`, `Ctrl`, `Shift` or `Alt` held and no handler
  before it having called `preventDefault`. Ask it before taking a link's click over: any other click asks the browser
  for a new tab, a new window or a download.
- `longPressDelayMs` holds the bounds and default of `longPressDelayMs` props.
