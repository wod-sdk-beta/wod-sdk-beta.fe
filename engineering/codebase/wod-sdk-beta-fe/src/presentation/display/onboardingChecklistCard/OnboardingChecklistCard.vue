<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the checklist card. */
export interface OnboardingChecklistCardProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The card heading; the `title` slot replaces it. */
  readonly title?: string;

  /** Whether the list starts open. Default `true`. */
  readonly defaultOpen?: boolean;

  /** Whether the card removes itself once every task is done. Default `false`. */
  readonly canDismissOnComplete?: boolean;

  /** The delay in milliseconds between the last task and the dismissal. Default 2000. */
  readonly dismissDelayMs?: number;
}
</script>

<script setup lang="ts">
import { computed, provide, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { translateCount } from '../../../foundation/i18n/TranslateCount';
import { Icon } from '../../../foundation/icons';
import { cn, FocusRing, useRootAttrs } from '../../../foundation/styles';
import CollapsibleGroup from '../collapsibleGroup/CollapsibleGroup.vue';
import CollapsibleGroupContent from '../collapsibleGroup/CollapsibleGroupContent.vue';
import CollapsibleGroupTrigger from '../collapsibleGroup/CollapsibleGroupTrigger.vue';
import { OnboardingHeaderClass } from './OnboardingChecklistCard.variants';
import {
  OnboardingContextKey,
  OnboardingRegistryKey,
  type OnboardingContextValue,
  type OnboardingRegistry,
  type OnboardingTaskRecord,
} from './OnboardingChecklistCardContext';

/** Renders a checklist card whose progress counts the `OnboardingChecklistCardTask` rows in its default slot. */
defineOptions({ name: 'OnboardingChecklistCard', inheritAttrs: false });

const componentProps = withDefaults(defineProps<OnboardingChecklistCardProps>(), {
  defaultOpen: true,
  canDismissOnComplete: false,
  dismissDelayMs: 2000,
});

const emit = defineEmits<{
  /** Fires when the card dismisses itself, `dismissDelayMs` after the reader completes the last task. */
  close: [];
}>();

defineSlots<{
  /** The `OnboardingChecklistCardTask` rows that drive the progress meter. */
  default?(): unknown;

  /** The card heading, in place of the `title` prop. */
  title?(): unknown;
}>();

const props = useLocaleDefaults(componentProps, 'OnboardingChecklistCard', { title: 'Get started' });
const locale = useLocale();
const { classes, rest } = useRootAttrs(() => 'overflow-hidden rounded-lg border border-border bg-card shadow-sm');
const card = useTemplateRef<InstanceType<typeof CollapsibleGroup>>('card');

const open = ref(props.defaultOpen);
const dismissed = ref(false);
const tasks = shallowRef<ReadonlyArray<OnboardingTaskRecord>>([]);

const total = computed(() => tasks.value.length);
const done = computed(() => tasks.value.filter((task) => task.isDone).length);
const complete = computed(() => total.value > 0 && done.value === total.value);

const fillClasses = computed(() =>
  cn('h-full bg-primary transition-[width] duration-300', complete.value && 'bg-success'),
);

const fillStyle = computed(() => ({
  width: total.value ? `${(done.value / total.value) * 100}%` : '0%',
}));

const chevronClasses = computed(() => cn('text-muted-foreground transition-transform', open.value && 'rotate-180'));

// Dismisses the card once it stays complete for the delay.
watch(
  [complete, () => props.canDismissOnComplete, () => props.dismissDelayMs, dismissed],
  ([isComplete, canDismiss, delayMs, isDismissed], _previous, onCleanup) => {
    if (!canDismiss || !isComplete || isDismissed) return;
    const handle = window.setTimeout(() => {
      dismissed.value = true;
      emit('close');
    }, delayMs);
    onCleanup(() => window.clearTimeout(handle));
  },
  { immediate: true, flush: 'post' },
);

function setOpen(value: boolean): void {
  open.value = value;
}

/** Words the tasks done out of all, in the form the number of all takes. */
function progressText(): string {
  return translateCount(
    locale,
    total.value,
    { done: done.value, total: total.value },
    {
      one: ['OnboardingChecklistCard.progressOne', '{done} of {total} task complete'],
      many: ['OnboardingChecklistCard.progress', '{done} of {total} tasks complete'],
    },
  );
}

// A slot is a function, so the card cannot read its rows' props: each task registers itself.
provide<OnboardingRegistry>(OnboardingRegistryKey, {
  register: (task) => {
    if (!tasks.value.includes(task)) tasks.value = [...tasks.value, task];
  },
  unregister: (task) => {
    tasks.value = tasks.value.filter((existing) => existing !== task);
  },
});

provide<OnboardingContextValue>(OnboardingContextKey, {
  get open() {
    return open.value;
  },
  setOpen,
});

defineExpose({ el: computed(() => card.value?.el ?? null) });
</script>

<template>
  <CollapsibleGroup v-if="!dismissed" ref="card" :open="open" v-bind="rest" :class="classes" @update:open="setOpen">
    <CollapsibleGroupTrigger :class="[OnboardingHeaderClass, FocusRing.Ring]">
      <div class="flex-1">
        <div class="text-sm font-medium text-foreground">
          <slot name="title">{{ props.title }}</slot>
        </div>
        <div class="mt-1 text-xs text-muted-foreground">
          {{ progressText() }}
        </div>
        <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
          <div :class="fillClasses" :style="fillStyle" />
        </div>
      </div>
      <Icon :icon="ChevronDown" :size="16" :class="chevronClasses" />
    </CollapsibleGroupTrigger>
    <!-- Force-mounted: a task counts only while it is mounted. -->
    <CollapsibleGroupContent is-force-mounted>
      <ul role="list" class="border-t border-border">
        <slot />
      </ul>
    </CollapsibleGroupContent>
  </CollapsibleGroup>
</template>
