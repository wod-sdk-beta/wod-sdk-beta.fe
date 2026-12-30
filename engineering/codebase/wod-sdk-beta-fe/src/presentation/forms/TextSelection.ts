/* The text and caret an editing command reads and returns, for the textarea editors. Internal. */
import { nextTick } from 'vue';

/** Defines a text with a selected part; `start` equals `end` for a bare caret. */
export interface TextSelection {
  readonly value: string;
  readonly start: number;
  readonly end: number;
}

/** The line breaks a textarea rewrites to `\n`: those of Windows and of an old Mac. */
const ForeignLineBreakRegex = /\r\n?/g;

/** The command that types a text over the selection: `document.execCommand` alone keeps the field's own undo. */
const InsertCommand = 'insertText';

/** The command that removes the selection. */
const DeleteCommand = 'delete';

/** Counts the characters two texts share at their start, or at their end. */
function sharedLength(left: string, right: string, limit: number, isFromEnd: boolean): number {
  let length = 0;
  while (length < limit) {
    const isSame = isFromEnd
      ? left[left.length - 1 - length] === right[right.length - 1 - length]
      : left[length] === right[length];
    if (!isSame) break;
    length += 1;
  }
  return length;
}

/** Extends a textarea with reading its selection and writing an edited text back. */
export const TextSelectionExtensions = {
  /** Returns a text with the line breaks a textarea holds, so an index into one is an index into the other. */
  toFieldText(text: string): string {
    return text.includes('\r') ? text.replace(ForeignLineBreakRegex, '\n') : text;
  },

  /** Reads the text of a textarea and what is selected in it. */
  read(textarea: HTMLTextAreaElement): TextSelection {
    return { value: textarea.value, start: textarea.selectionStart, end: textarea.selectionEnd };
  },

  /** Returns where the line that holds a position starts. */
  lineStart(value: string, position: number): number {
    // `lastIndexOf` reads a negative start as 0, and would find a line break at the very beginning.
    return position === 0 ? 0 : value.lastIndexOf('\n', position - 1) + 1;
  },

  /**
   * Writes an edited text into a textarea as one step of its own undo, and selects the given part.
   *
   * @param write Takes the text where the browser has no such command; elsewhere the field's `input` event reports it.
   */
  async apply(textarea: HTMLTextAreaElement, next: TextSelection, write: (value: string) => void): Promise<void> {
    textarea.focus();
    if (textarea.value !== next.value && !TextSelectionExtensions.edit(textarea, next.value)) write(next.value);
    await nextTick();
    textarea.setSelectionRange(next.start, next.end);
  },

  /** @internal Replaces the part of a textarea that differs from a text, and reports whether the browser did it. */
  edit(textarea: HTMLTextAreaElement, text: string): boolean {
    const { value, ownerDocument } = textarea;
    const shorter = Math.min(value.length, text.length);
    const head = sharedLength(value, text, shorter, false);
    const tail = sharedLength(value, text, shorter - head, true);
    const inserted = text.slice(head, text.length - tail);

    textarea.setSelectionRange(head, value.length - tail);
    if (typeof ownerDocument.execCommand !== 'function') return false;
    return inserted === ''
      ? ownerDocument.execCommand(DeleteCommand)
      : ownerDocument.execCommand(InsertCommand, false, inserted);
  },
} as const;
