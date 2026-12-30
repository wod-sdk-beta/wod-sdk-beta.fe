<script lang="ts">
import type { ReportUnreadable } from './FieldBinding';
import type { FormControlChromeKind } from './FormControlContext';

/** Defines the props of `FormControlProvider`. */
export interface FormControlProviderProps {
  /** The id override for the auto-generated id (also used as control's `id`). */
  readonly id?: string;
  /** The field's error messages — exposed to chrome via context. */
  readonly errors?: ReadonlyArray<string>;
  readonly isInvalid?: boolean;
  readonly isDisabled?: boolean;
  readonly isRequired?: boolean;
  readonly isReadOnly?: boolean;
  /** The bound form field's ear for text the control cannot read. */
  readonly reportUnreadable?: ReportUnreadable;
}

type ChromeCounts = Record<FormControlChromeKind, number>;
</script>

<script setup lang="ts">
import { provide, shallowRef, useId } from 'vue';
import { FormControlKey, type FormControlContextValue } from './FormControlContext';

/** Wires a control to its label, helper and error through stable ids, and renders no element of its own. */
defineOptions({ name: 'FormControlProvider' });

const props = withDefaults(defineProps<FormControlProviderProps>(), {
  isInvalid: false,
  isDisabled: false,
  isRequired: false,
  isReadOnly: false,
});

defineSlots<{
  /** The field subtree — the control plus its label, helper, and error chrome. */
  default(): unknown;
}>();

// Stable across the server render and hydration.
const generatedId = useId();

const chrome = shallowRef<ChromeCounts>({ label: 0, helper: 0, error: 0 });

function registerChrome(kind: FormControlChromeKind): () => void {
  chrome.value = { ...chrome.value, [kind]: chrome.value[kind] + 1 };
  return () => {
    chrome.value = { ...chrome.value, [kind]: chrome.value[kind] - 1 };
  };
}

const id = (): string => props.id ?? generatedId;

// Getters, so every field is re-read on access.
const context: FormControlContextValue = {
  get id() {
    return id();
  },
  get labelId() {
    return `${id()}-label`;
  },
  get helperId() {
    return `${id()}-helper`;
  },
  get errorId() {
    return `${id()}-error`;
  },
  get labelledBy() {
    return chrome.value.label > 0 ? `${id()}-label` : undefined;
  },
  get describedBy() {
    return (
      [chrome.value.helper > 0 && `${id()}-helper`, chrome.value.error > 0 && `${id()}-error`]
        .filter(Boolean)
        .join(' ') || undefined
    );
  },
  get errors() {
    return props.errors;
  },
  get isInvalid() {
    return props.isInvalid;
  },
  get isDisabled() {
    return props.isDisabled;
  },
  get isRequired() {
    return props.isRequired;
  },
  get isReadOnly() {
    return props.isReadOnly;
  },
  registerChrome,
  get reportUnreadable() {
    return props.reportUnreadable;
  },
};

provide(FormControlKey, context);
</script>

<template>
  <slot />
</template>
