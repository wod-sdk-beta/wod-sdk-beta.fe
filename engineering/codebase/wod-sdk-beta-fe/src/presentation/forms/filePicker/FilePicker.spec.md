# FilePicker

Renders a button that opens the system's file dialog through a visually hidden `<input type="file">`.

Source: [FilePicker.vue](FilePicker.vue).

Public import: `import { FilePicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The button is what a screen reader meets: it is described by the field's messages, "Required" and "Read only", is marked invalid, and inside a `Field` is named by the label and its own text. A caller's `aria-label` or `aria-labelledby` names it too.
- The hidden native input keeps the field's id, so the label opens the dialog. It is out of the accessibility tree and the tab order, and hands a focus to the button. Attributes such as `accept`, `multiple`, `name` and `form` go to it.
- Each pick is reported as a list of its own. A cleared choice is an empty list.
- Files dropped on the button or the text beside it are picked too: those `accept` takes, the first of them alone without `multiple`. A dropped folder is skipped. The button shows during the drag whether the files would be refused, and a drop with none to take changes nothing ([UseFileDrop](../UseFileDrop.spec.md)).
- The text beside the button describes it, so a screen reader hears what is picked.
- Without a `name` the picker keeps no value: the input is emptied after the pick.
- With a `name` the input holds the pick, so its form submits the files; a form reset drops them and reports an empty list. Opening the dialog empties the input, so the same file picked again is reported again, and a cancelled dialog gives the files back.
- Disabled, nothing opens and nothing is submitted. Read-only, the button takes focus, says "Read only" and opens nothing; held files are still submitted. Either lock refuses a dropped file, which the browser would open in place of the page.

## Props

Inherited contracts: `extends /* @vue-ignore */ NativeFileAttributes` -- what the file input takes and submits,
such as `accept`, `capture`, `multiple`, `name` and `form`, with the [element set](../NativeElementAttributes.spec.md).

| Prop         | Type               | Required | Default                    | Meaning                                                                                                  |
| ------------ | ------------------ | -------- | -------------------------- | -------------------------------------------------------------------------------------------------------- |
| `label`      | `string \| number` | no       | `'Choose file'`, localized | The button's text. Default `"Choose file"`, localized. Fill the `label` slot instead for richer content. |
| `preview`    | `string \| number` | no       | —                          | The text beside the button, such as the file's name. Fill the `preview` slot instead for richer content. |
| `size`       | `ControlSize`      | no       | —                          | The button's size. Default `md`.                                                                         |
| `id`         | `string`           | no       | —                          | The native input's id. Default the surrounding field's.                                                  |
| `isDisabled` | `boolean`          | no       | —                          | Disables the picker. Falls back to the surrounding field's `isDisabled`.                                 |
| `isReadOnly` | `boolean`          | no       | —                          | Keeps the button focusable but opens no dialog. Falls back to the surrounding field's `isReadOnly`.      |
| `isRequired` | `boolean`          | no       | —                          | Describes the button as "Required". Falls back to the surrounding field's `isRequired`.                  |

## Emits

| Event          | Payload                        | Meaning                                                                                                       |
| -------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `files-change` | `[files: ReadonlyArray<File>]` | Fires when the reader picks files in the dialog or drops them, with an empty list once the choice is cleared. |

## Slots

| Slot      | Props | Meaning                              |
| --------- | ----- | ------------------------------------ |
| `label`   | —     | Replaces the button's text.          |
| `preview` | —     | Replaces the text beside the button. |

## Exposed handle

`{ el }`: the rendered `<input type="file">`.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [FilePickers.dom.test.ts](../../../../tests/unit/presentation/forms/FilePickers.dom.test.ts), [NativeFormState.dom.test.ts](../../../../tests/unit/presentation/forms/NativeFormState.dom.test.ts) (locks), [ReadOnlyControls.browser.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyControls.browser.test.ts) (read-only look), [Editors.browser.test.ts](../../../../tests/unit/presentation/forms/Editors.browser.test.ts) (files that outlive the pick), [FilePickerDrop.browser.test.ts](../../../../tests/unit/presentation/forms/FilePickerDrop.browser.test.ts) (dropped files).
