import { inject, type InjectionKey, type ShallowRef } from 'vue';

/** Defines what `EditableInput` shares with its parts. A live-getter object: read fields off it, never destructure. */
export interface EditableInputContextValue {
  /** The committed value. */
  readonly value: string;

  /** The in-flight edit buffer. */
  readonly draft: string;

  /** Replaces the edit buffer; ignored while the value is locked. */
  readonly setDraft: (value: string) => void;

  /** Whether the input is showing instead of the preview. */
  readonly isEditing: boolean;

  /** Enters or leaves edit mode; a locked value cannot enter it. */
  readonly setEditing: (editing: boolean) => void;

  /** Commits the draft and leaves edit mode. */
  readonly submit: () => void;

  /** Discards the draft and leaves edit mode. */
  readonly cancel: () => void;

  /** The preview text shown when the value is empty. */
  readonly placeholder: string;

  /** The root's `aria-label`, which names the input too. */
  readonly ariaLabel: string | undefined;

  /** The id of what labels the root, the surrounding field's label by default. */
  readonly labelledBy: string | undefined;

  /** Whether the control is disabled. */
  readonly isDisabled: boolean;

  /** Whether the value is read-only. */
  readonly isReadOnly: boolean;

  /** Whether the surrounding field is invalid. */
  readonly isInvalid: boolean;

  /** Whether blurring the input commits the draft. */
  readonly canSubmitOnBlur: boolean;

  /** Whether Enter commits the draft. */
  readonly canSubmitOnEnter: boolean;

  /** Whether Escape discards the draft. */
  readonly canCancelOnEscape: boolean;

  /** The input while the value is edited, which the focus and caret effect reads. */
  readonly inputEl: ShallowRef<HTMLInputElement | null>;

  /** The preview while the value is read, which takes the focus back after an edit. */
  readonly previewEl: ShallowRef<HTMLElement | null>;
}

/** Identifies the inline-edit context. */
export const EditableInputKey: InjectionKey<EditableInputContextValue> = Symbol('wod.editable');

/** Reads the surrounding editable context; throws when used outside an `<EditableInput>`. */
export function useEditableContext(): EditableInputContextValue {
  const context = inject(EditableInputKey, null);
  if (!context) throw new Error('EditableInput.* must be used inside <EditableInput>');
  return context;
}
