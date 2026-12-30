<script lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a control's error copy. */
export interface FieldErrorCalloutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The node's own id; an explicit one detaches it from the context's `errorId` and `aria-describedby`. */
  readonly id?: string;

  /** The one hand-written message; it, or the default slot, overrides the context's `errors`. */
  readonly message?: string | number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useHasSlot } from '../../../foundation/dom';
import { useFormControl, useFormControlChrome } from '../../../foundation/primitives';

/** Renders an invalid control's error copy — every merged context error, or one hand-written override. */
defineOptions({ name: 'FieldErrorCallout', inheritAttrs: false });

const props = defineProps<FieldErrorCalloutProps>();

defineSlots<{
  /** The hand-written message, overriding the context's errors. Falls back to the `message` prop. */
  default?(): unknown;
}>();

/* `ctx` is a live-getter object — read fields off it, never destructure. */
const ctx = useFormControl();

const hasMessageSlot = useHasSlot('default');

/* An empty `message` with no slot falls through to the context's errors. */
const hasChildren = computed(() => (props.message != null && props.message !== '') || hasMessageSlot.value);

const messages = computed<ReadonlyArray<string>>(() => (hasChildren.value ? [] : (ctx?.errors ?? [])));

const isShown = computed(() => (hasChildren.value || messages.value.length > 0) && (ctx ? ctx.isInvalid : true));

/* Registered only under the context id: with an explicit `id` the context's errorId is not in the DOM. */
useFormControlChrome('error', () => isShown.value && props.id == null);

const errorId = computed(() => props.id ?? ctx?.errorId);

const { classes, rest } = useRootAttrs(() => 'text-sm text-destructive-soft-foreground');

const root = useTemplateRef<HTMLParagraphElement>('root');

defineExpose({ el: root });
</script>

<template>
  <p v-if="isShown" ref="root" :id="errorId" :class="classes" v-bind="rest">
    <template v-if="hasChildren">
      <slot>{{ message }}</slot>
    </template>
    <template v-else-if="messages.length === 1">{{ messages[0] }}</template>
    <template v-else>
      <!-- Keyed on the index: two rules can emit the same copy, and a duplicate key patches worse. -->
      <span v-for="(entry, index) in messages" :key="index" class="block">{{ entry }}</span>
    </template>
  </p>
</template>
