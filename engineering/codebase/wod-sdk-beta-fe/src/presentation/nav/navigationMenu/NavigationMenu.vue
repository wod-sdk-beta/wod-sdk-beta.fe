<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the site navigation bar. */
export interface NavigationMenuProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The value of the item whose panel is open, or `null` if none. Controlled. */
  readonly modelValue?: string | null;

  /** The initially-open item value when uncontrolled. Default `null`. */
  readonly defaultValue?: string | null;
}

/** @internal The accessible name used without an `aria-label` and without a translation. */
const DefaultLabel = 'Main navigation';
</script>

<script setup lang="ts">
import { computed, provide, useAttrs, useTemplateRef } from 'vue';
import { AriaAttribute } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { navigationMenuContextKey } from './NavigationMenuContext';

/** Renders the top-level site navigation bar, holding one expandable panel open at a time. */
defineOptions({ name: 'NavigationMenu', inheritAttrs: false });

/** The `NavigationMenuList` tree. */
defineSlots<{ default(): unknown }>();

/* An absent `modelValue` stays `undefined`, which selects uncontrolled mode; `null` is a real value. */
const props = withDefaults(defineProps<NavigationMenuProps>(), { modelValue: undefined, defaultValue: null });

const emit = defineEmits<{
  /** Fires when the reader opens a different item — carries its value, or `null` once all close. */
  'update:modelValue': [value: string | null];
}>();

const attrs = useAttrs();
const locale = useLocale();
const el = useTemplateRef<HTMLElement>('el');

const { value: activeId, setValue: setActiveId } = useControlled<string | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue,
  onChange: (next) => emit('update:modelValue', next),
});

provide(navigationMenuContextKey, { activeId, setActiveId });

const label = computed(
  () => (attrs[AriaAttribute.Label] as string | undefined) ?? locale.t('NavigationMenu.label', undefined, DefaultLabel),
);
const { classes, rest } = useRootAttrs(() => 'relative', [AriaAttribute.Label]);

defineExpose({ el });
</script>

<template>
  <nav ref="el" v-bind="rest" :aria-label="label" :class="classes"><slot /></nav>
</template>
