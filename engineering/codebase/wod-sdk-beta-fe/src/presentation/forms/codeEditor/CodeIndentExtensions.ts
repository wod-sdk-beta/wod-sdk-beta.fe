import { TextSelectionExtensions, type TextSelection } from '../TextSelection';

/** Defines the whitespace one indent step is made of. */
export interface CodeIndent {
  /** Whether a step is one tab character. */
  readonly isTab: boolean;

  /** The spaces in a step of spaces. */
  readonly size: number;
}

/** Extends source text with Tab and Shift+Tab. */
export const CodeIndentExtensions = {
  /** Returns the characters of one step. */
  step({ isTab, size }: CodeIndent): string {
    return isTab ? '\t' : ' '.repeat(size);
  },

  /** Inserts a step at a caret, or before every selected line. */
  indent({ value, start, end }: TextSelection, indent: CodeIndent): TextSelection {
    const step = CodeIndentExtensions.step(indent);
    if (start === end) {
      const caret = start + step.length;
      return { value: value.slice(0, start) + step + value.slice(end), start: caret, end: caret };
    }

    const from = TextSelectionExtensions.lineStart(value, start);
    const lines = value.slice(from, end).split('\n');
    // A last line with nothing selected on it is indented too, and the selection stops before that step.
    const steps = lines.at(-1) === '' ? lines.length - 1 : lines.length;
    return {
      value: value.slice(0, from) + lines.map((line) => step + line).join('\n') + value.slice(end),
      start: start + step.length,
      end: end + step.length * steps,
    };
  },

  /** Removes up to one step before a caret, or from every selected line. */
  outdent({ value, start, end }: TextSelection, { isTab, size }: CodeIndent): TextSelection {
    const pattern = isTab ? /^\t/ : new RegExp(`^ {1,${Math.max(1, size)}}`);
    const from = TextSelectionExtensions.lineStart(value, start);
    const lines = value.slice(from, end).split('\n');
    const shortened = lines.map((line) => line.replace(pattern, ''));
    const block = shortened.join('\n');
    const nextStart = Math.max(from, start - (lines[0]!.length - shortened[0]!.length));
    return {
      value: value.slice(0, from) + block + value.slice(end),
      start: nextStart,
      end: Math.max(nextStart, from + block.length),
    };
  },
} as const;
