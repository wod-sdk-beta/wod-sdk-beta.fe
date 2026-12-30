<script lang="ts">
import { inject, provide, type InjectionKey } from 'vue';
import { useOpenState, type OpenStateHandle, type OpenStateProps } from '../../../foundation/state';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines what an `ActionSheet` shares with its rows. */
export type ActionSheetContextValue = OpenStateHandle;

export const actionSheetContextKey: InjectionKey<ActionSheetContextValue> = Symbol('wod.actionSheet');

/** Returns the context of the enclosing `ActionSheet`. */
export function useActionSheetContext(): ActionSheetContextValue {
  const context = inject(actionSheetContextKey, null);
  if (!context) throw new Error('ActionSheet.* must be used inside <ActionSheet>');
  return context;
}

/** Defines props for the bottom sheet of actions. */
export interface ActionSheetProps extends OpenStateProps, /* @vue-ignore */ NativeElementAttributes {
  /** The heading above the rows; it names the sheet. The `title` slot is the rich override. */
  readonly title?: string;

  /** The line under the heading. The `description` slot is the rich override. */
  readonly description?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { Side, useRootAttrs } from '../../../foundation/styles';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '../drawer';

/** Renders a bottom drawer of stacked action rows with a separate row that cancels. */
defineOptions({ name: 'ActionSheet', inheritAttrs: false });

defineSlots<{
  /** The rows: `ActionSheetAction` and `ActionSheetCancel`. */
  default(): unknown;

  /** The rich override for the `title` prop. */
  title?(): unknown;

  /** The rich override for the `description` prop. */
  description?(): unknown;
}>();

const props = withDefaults(defineProps<ActionSheetProps>(), { open: undefined, defaultOpen: false });

const emit = defineEmits<{
  /** Fires when the sheet opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];
}>();

const { open: isOpen, setOpen } = useOpenState(props, emit);
const { classes, rest } = useRootAttrs(() => 'mx-auto max-w-md rounded-t-xl bg-card p-2 text-card-foreground');

const hasTitleSlot = useHasSlot('title');
const hasDescriptionSlot = useHasSlot('description');
const hasTitle = computed(() => Boolean(props.title) || hasTitleSlot.value);
const hasDescription = computed(() => Boolean(props.description) || hasDescriptionSlot.value);

provide(actionSheetContextKey, { open: isOpen, setOpen });
</script>

<template>
  <Drawer :open="isOpen" :side="Side.Bottom" @update:open="setOpen">
    <DrawerContent v-bind="rest" :class="classes">
      <div v-if="hasTitle || hasDescription" class="px-3 py-2 text-center">
        <DrawerTitle v-if="hasTitle" class="text-sm font-medium text-muted-foreground">
          <slot name="title">{{ props.title }}</slot>
        </DrawerTitle>
        <DrawerDescription v-if="hasDescription" class="mt-1 text-xs text-muted-foreground">
          <slot name="description">{{ props.description }}</slot>
        </DrawerDescription>
      </div>
      <div class="flex flex-col gap-px overflow-hidden rounded-lg bg-border"><slot /></div>
    </DrawerContent>
  </Drawer>
</template>
