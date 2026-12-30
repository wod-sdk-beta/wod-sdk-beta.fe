<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `KeyboardShortcutText`. */
export interface KeyboardShortcutTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The keys in order, such as `['Ctrl', 'K']`. */
  readonly keys: ReadonlyArray<string>;

  /** The connector between keys; `' '` spaces them. Default `+`. */
  readonly separator?: string;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import KbdText from '../kbdText/KbdText.vue';

/** Renders a `keys` sequence as `KbdText` keys joined by connectors, left to right in any language. */
defineOptions({ name: 'KeyboardShortcutText', inheritAttrs: false });

const props = withDefaults(defineProps<KeyboardShortcutTextProps>(), { separator: '+' });

const { classes, rest } = useRootAttrs(() => 'inline-flex items-center gap-1 text-muted-foreground');
const el = useTemplateRef<HTMLSpanElement>('el');

defineExpose({ el });
</script>

<template>
  <span ref="el" dir="ltr" v-bind="rest" :class="classes">
    <template v-for="(keyLabel, i) in props.keys" :key="i">
      <span v-if="i > 0" aria-hidden="true">{{ props.separator }}</span>
      <KbdText>{{ keyLabel }}</KbdText>
    </template>
  </span>
</template>
