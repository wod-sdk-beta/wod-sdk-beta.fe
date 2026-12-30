# UseFileDrop

Takes the files dropped on a control, and tells during the drag whether it would refuse them.

Source: [UseFileDrop.ts](UseFileDrop.ts) · look: [FileDropStyles.ts](FileDropStyles.ts). Internal: not exported from the barrel.

## Contract

- `useFileDrop({ accept, isInactive, onDrop })` returns `dragState` and `listeners`. Bind `v-on="drop.listeners"` on the element that takes the drop.
- `dragState` is `over` while files are dragged over the element and `reject` when `accept` refuses the type of one; the browser tells no name or size before the drop, so an extension in `accept` refuses nothing yet.
- `onDrop` takes every dropped file: the control splits them by its own limits. A folder is left out, and a drop of folders alone calls nothing.
- A drag without files, such as text or a link, is left to the page.
- A locked control ends a running drag and refuses the drop: the browser would open the file in place of the page.

## Verification

- [FilePickers.dom.test.ts](../../../tests/unit/presentation/forms/FilePickers.dom.test.ts) through FileUploadPicker, and [FilePickerDrop.browser.test.ts](../../../tests/unit/presentation/forms/FilePickerDrop.browser.test.ts) through FilePicker.
