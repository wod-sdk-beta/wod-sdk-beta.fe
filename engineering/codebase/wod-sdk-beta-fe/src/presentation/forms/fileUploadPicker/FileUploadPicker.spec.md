# FileUploadPicker

Renders a zone that takes dropped files, or opens the file dialog, and splits them into accepted and rejected.

Source: [FileUploadPicker.vue](FileUploadPicker.vue).

Public import: `import { FileUploadPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- A click, Enter, Space or a drop hands files over, split by `accept`, `maxSize` and the count. Without `multiple` the first file that fits is accepted and the rest are refused with `FileRejectionReason.Count`.
- A drag shows whether its files would be refused by type; the browser tells no name or size before the drop. A drag without files, such as text, is left to the page ([UseFileDrop](../UseFileDrop.spec.md)).
- Without `multiple` the default headline asks for one file, and the zone says "One file only" to a screen reader whatever its headline.
- The zone is what a screen reader meets: it is described by the field's messages, "Required" and "Read only", is marked invalid, and inside a `Field` is named by the label and its own text. A caller's `aria-label` or `aria-labelledby` names it too.
- The hidden native input keeps the field's id, so the label opens the dialog. It is out of the accessibility tree and the tab order, and hands a focus to the zone. Other attributes go to it, except `name`.
- The picker keeps no value: it reports each pick and empties the input, so the same file picked again is reported again.
- A form gets nothing from it: the files leave through `files-change`. Submit what the upload gave back, such as its ids, in hidden inputs (§ Submitting).
- Disabled, the zone leaves the tab order. Read-only, it takes focus, says "Read only" and takes no file. A lock ends a drag, and a locked zone refuses a dropped file, which the browser would open in place of the page.

## Props

Inherited contracts: `extends /* @vue-ignore */ Omit<NativeFileAttributes, 'name'>` -- what the file input takes,
such as `capture`, with the [element set](../NativeElementAttributes.spec.md). The component submits nothing, so `name` is not among them.

| Prop         | Type               | Required | Default | Meaning                                                                                                     |
| ------------ | ------------------ | -------- | ------- | ----------------------------------------------------------------------------------------------------------- |
| `accept`     | `string`           | no       | —       | The accepted types as an `accept` token list, such as `"image/*,.pdf"`. Default any.                        |
| `multiple`   | `boolean`          | no       | `false` | Whether the reader may pick more than one file. Default `false`.                                            |
| `maxSize`    | `number`           | no       | —       | The greatest size of one file, in bytes. Default none.                                                      |
| `maxFiles`   | `number`           | no       | —       | The greatest number of files of one pick while `multiple`. Default none.                                    |
| `isInvalid`  | `boolean`          | no       | —       | The invalid state. Falls back to the surrounding field's `isInvalid`.                                       |
| `label`      | `string \| number` | no       | —       | The zone's headline. Default an invitation to drop one file, or files while `multiple`, localized.          |
| `helper`     | `string \| number` | no       | —       | The line under the headline, such as the accepted types. Fill the `helper` slot instead for richer content. |
| `isDisabled` | `boolean`          | no       | —       | Disables the picker. Falls back to the surrounding field's `isDisabled`.                                    |
| `isReadOnly` | `boolean`          | no       | —       | Keeps the zone focusable but takes no files. Falls back to the surrounding field's `isReadOnly`.            |
| `isRequired` | `boolean`          | no       | —       | Describes the zone as "Required". Falls back to the surrounding field's `isRequired`.                       |
| `id`         | `string`           | no       | —       | The native input's id. Default the surrounding field's.                                                     |

## Submitting

Upload in `files-change`, and give the form the ids the upload returned:

```vue
<FileUploadPicker multiple @files-change="upload" />
<input v-for="id in uploadedIds" :key="id" type="hidden" name="attachments" :value="id" />
```

## Emits

| Event          | Payload                                                                   | Meaning                                                                       |
| -------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `files-change` | `[accepted: ReadonlyArray<File>, rejected: ReadonlyArray<FileRejection>]` | Fires when the reader drops or picks files, split into accepted and rejected. |

## Slots

| Slot      | Props | Meaning                                                       |
| --------- | ----- | ------------------------------------------------------------- |
| `default` | —     | The content under the zone, such as the list of picked files. |
| `label`   | —     | Replaces the headline.                                        |
| `helper`  | —     | Replaces the line under the headline.                         |

## Exposed handle

`{ el }`: the rendered `<input type="file">`.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [FilePickers.dom.test.ts](../../../../tests/unit/presentation/forms/FilePickers.dom.test.ts), [NativeFormState.dom.test.ts](../../../../tests/unit/presentation/forms/NativeFormState.dom.test.ts) (locks), [ReadOnlyControls.browser.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyControls.browser.test.ts) (read-only look).
