import {
  defineComponent,
  h,
  inject,
  onErrorCaptured,
  onMounted,
  provide,
  shallowRef,
  Teleport,
  type InjectionKey,
} from 'vue';

const OptionCollectionKey: InjectionKey<boolean> = Symbol('presentation.optionCollection');

/** Reports whether an option renders inside a closed picker's collection: it registers and renders nothing. */
export function useOptionCollection(): boolean {
  return inject(OptionCollectionKey, false);
}

/** Mounts a closed picker's option slot off the document, so its labels register; client-only and best-effort. */
export const OptionCollection = defineComponent({
  name: 'OptionCollection',
  props: {
    /** Renders the slot into the detached element while true; the picker passes its closed state. */
    isActive: { type: Boolean, required: true },
  },
  setup(props, { slots }) {
    provide(OptionCollectionKey, true);

    const host = shallowRef<HTMLElement | null>(null);
    const hasFailed = shallowRef(false);

    onMounted(() => {
      host.value = document.createElement('div');
    });

    onErrorCaptured(() => {
      hasFailed.value = true;
      return false;
    });

    return () =>
      host.value && props.isActive && !hasFailed.value
        ? h(Teleport, { to: host.value }, slots.default?.() ?? [])
        : null;
  },
});
