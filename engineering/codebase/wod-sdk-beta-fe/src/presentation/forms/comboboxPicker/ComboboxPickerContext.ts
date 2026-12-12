import { inject, type InjectionKey, type ShallowRef } from 'vue';

/** Represents one registered option in the combobox list. */
export interface ComboboxPickerItemEntry {
  id: string;
  value: string;
  isDisabled: boolean;
  /**
   * The plain-text label.
   *
   * React registered the item's `children` (a `ReactNode`) and narrowed it with a
   * `typeof === 'string'` check before filling the input. A slot cannot be captured into a
   * registry, so this is `string | number` — the same call `SelectPickerOption.label` makes. Rich
   * rows stay available through `<ComboboxPickerItem>`'s default slot.
   */
  label: string | number;
}

/**
 * The seam between `ComboboxPicker` and its `Input` / `Content` / `Item` children.
 *
 * React attached those as `ComboboxPicker.Input` / `.Content` / … statics over a `createContext`.
 * An SFC's generated default export cannot carry statics cleanly, so they ship as sibling
 * components and share state through provide/inject instead.
 *
 * Every field but the functions and the element refs is a live getter — read them off the
 * object, don't destructure.
 */
export interface ComboboxPickerContextValue {
  readonly open: boolean;
  setOpen: (open: boolean) => void;
  /** The selected value; `null` while nothing is selected. */
  readonly value: string | null;
  setValue: (value: string | null) => void;
  readonly inputValue: string;
  setInputValue: (input: string) => void;
  readonly activeId: string | null;
  setActiveId: (id: string | null) => void;
  registerItem: (entry: ComboboxPickerItemEntry) => void;
  unregisterItem: (id: string) => void;
  /** The registered options in mount order. Reactive, unlike React's `useRef` array. */
  readonly items: ReadonlyArray<ComboboxPickerItemEntry>;
  /** Holds the DOM node of the text input — the panel anchors and sizes off it. */
  inputEl: ShallowRef<HTMLInputElement | null>;
  /** Holds the DOM node of the panel — the input's blur check tests containment against it. */
  contentEl: ShallowRef<HTMLElement | null>;
  readonly listboxId: string;
  /** Reports a disabled or read-only combobox alike — it neither opens nor changes. */
  readonly isDisabled: boolean;
  /** Reports a read-only combobox that is not also disabled: its input stays focusable and shows the value. */
  readonly isReadOnly: boolean;
  readonly isInvalid?: boolean;
  /** The surrounding field's control id, for the input; `undefined` outside a `Field`. */
  readonly id?: string;
  /** The surrounding field's `aria-describedby` target (helper and error chrome that is mounted). */
  readonly describedBy?: string;
  readonly isRequired?: boolean;
  selectItem: (entry: ComboboxPickerItemEntry, options?: { close?: boolean }) => void;
}

export const comboboxContextKey: InjectionKey<ComboboxPickerContextValue> = Symbol('wod.combobox');

/** Reads the surrounding combobox context; throws when used outside a `<ComboboxPicker>`. */
export function useComboboxContext(): ComboboxPickerContextValue {
  const ctx = inject(comboboxContextKey, null);
  if (!ctx) throw new Error('ComboboxPicker.* must be used inside <ComboboxPicker>');
  return ctx;
}
