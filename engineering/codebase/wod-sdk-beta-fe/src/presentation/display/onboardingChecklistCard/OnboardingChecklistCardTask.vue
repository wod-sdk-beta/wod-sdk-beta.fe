<script lang="ts">
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one checklist row. */
export interface OnboardingChecklistCardTaskProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** The task label; the `label` slot replaces it. */
  readonly label?: string;

  /** The helper line under the label; the `description` slot replaces it. */
  readonly description?: string;

  /** Whether the task is done. Default `false`. */
  readonly isDone?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, useTemplateRef } from 'vue';
import { Check } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { VisuallyHidden } from '../../../foundation/primitives';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { OnboardingRegistryKey, type OnboardingTaskRecord } from './OnboardingChecklistCardContext';

/** Renders one checklist row and registers it with the surrounding `OnboardingChecklistCard`. */
defineOptions({ name: 'OnboardingChecklistCardTask', inheritAttrs: false });

const props = withDefaults(defineProps<OnboardingChecklistCardTaskProps>(), { isDone: false });

const slots = defineSlots<{
  /** The task label, in place of the `label` prop. */
  label?(): unknown;

  /** The helper line, in place of the `description` prop. */
  description?(): unknown;

  /** The trailing controls, hidden once the task is done. */
  actions?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => [
  'flex items-start gap-3 px-4 py-3 transition-colors',
  props.isDone && 'opacity-60',
]);
const locale = useLocale();
const el = useTemplateRef<HTMLLIElement>('el');
const registry = inject(OnboardingRegistryKey, null);

const markerClasses = computed(() =>
  cn(
    'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border',
    props.isDone ? 'border-success bg-success text-success-foreground' : 'border-border',
  ),
);

const labelClasses = computed(() => cn('text-sm font-medium text-foreground', props.isDone && 'line-through'));

// A getter, so the card's progress follows `isDone` without the task registering again.
const record: OnboardingTaskRecord = {
  get isDone() {
    return props.isDone;
  },
};

onMounted(() => registry?.register(record));
onUnmounted(() => registry?.unregister(record));

/* The slot checks are functions, read during render, since slot presence is not reactive. */

function hasDescription(): boolean {
  return Boolean(props.description) || Boolean(slots.description);
}

defineExpose({ el });
</script>

<template>
  <li ref="el" :data-done="props.isDone || undefined" v-bind="rest" :class="classes">
    <span aria-hidden="true" :class="markerClasses">
      <Icon v-if="props.isDone" :icon="Check" :size="12" />
    </span>
    <div class="min-w-0 flex-1">
      <div :class="labelClasses">
        <slot name="label">{{ props.label }}</slot>
        <VisuallyHidden v-if="props.isDone">
          {{ locale.t('OnboardingChecklistCardTask.done', undefined, 'Completed') }}
        </VisuallyHidden>
      </div>
      <div v-if="hasDescription()" class="mt-0.5 text-xs text-muted-foreground">
        <slot name="description">{{ props.description }}</slot>
      </div>
    </div>
    <div v-if="$slots.actions && !props.isDone" class="shrink-0">
      <slot name="actions" />
    </div>
  </li>
</template>
