<script lang="ts">
/** Defines props for content rendered outside its place in the page. */
export interface PortalProps {
  /** The container to render into. Default: `document.body`. */
  readonly container?: HTMLElement | null;

  /** The optional named layer — sets `data-portal-name` on the wrapper. */
  readonly name?: string;

  /** Keep the content usable while a modal is open and out of every outside press, as a notice needs. Default false. */
  readonly isPersistent?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import { dataAttr } from '../../dom/DataAttr';
import { LayerKey, registerLayerPortal } from '../dismissableLayer/LayerStack';
import { FocusScopeKey } from '../focusScope/FocusScopeContext';
import { PersistentPortalAttribute } from './PersistentPortal';

/** Renders the slot into another DOM node after mount, still owned by the focus scope and layer around it. */
defineOptions({ name: 'Portal' });

const props = defineProps<PortalProps>();

defineSlots<{
  /** The content teleported into the target container. */
  default(): unknown;
}>();

const scope = inject(FocusScopeKey, null);
const layer = inject(LayerKey, null);

const wrapper = useTemplateRef<HTMLDivElement>('wrapper');
const isMounted = shallowRef(false);

const target = computed<HTMLElement | null>(() => (isMounted.value ? (props.container ?? document.body) : null));
const wrapperAttrs = computed(() => ({
  'data-portal-name': props.name,
  [PersistentPortalAttribute]: dataAttr(props.isPersistent),
}));

onMounted(() => {
  isMounted.value = true;
});

/** Ties the wrapper to its scope and layer, before the content's own mount hooks move focus. */
watch(
  wrapper,
  (node, _previous, onCleanup) => {
    if (!node) return;
    const releases = [scope?.registerPortal(node), layer && registerLayerPortal(layer, node)];
    onCleanup(() => releases.forEach((release) => release?.()));
  },
  { flush: 'sync' },
);
</script>

<template>
  <Teleport v-if="target" :to="target">
    <div ref="wrapper" v-bind="wrapperAttrs"><slot /></div>
  </Teleport>
</template>
