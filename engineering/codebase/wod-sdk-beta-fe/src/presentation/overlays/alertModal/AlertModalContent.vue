<script lang="ts">
import { ModalPhoneLayout, type ModalContentProps } from '../modal';

/** Defines props for the panel of an `AlertModal`: `ModalContent`'s, a `sheet` on phones by default. */
export type AlertModalContentProps = ModalContentProps;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ModalContent } from '../modal';

/** Renders the alert dialog's panel, a bottom sheet on phones. */
defineOptions({ name: 'AlertModalContent', inheritAttrs: false });

/** The panel content: the header, the body and the footer. */
defineSlots<{ default(): unknown }>();

// An absent boolean stays `undefined`, so `ModalContent`'s own default applies.
const props = withDefaults(defineProps<AlertModalContentProps>(), {
  showBackdrop: undefined,
  isBlurred: undefined,
  phoneLayout: ModalPhoneLayout.Sheet,
  canDragToDismiss: undefined,
});

const inner = useTemplateRef<InstanceType<typeof ModalContent>>('inner');
const el = computed(() => inner.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <ModalContent ref="inner" v-bind="{ ...props, ...$attrs }"><slot /></ModalContent>
</template>
