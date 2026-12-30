import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  useAttrs,
  watch,
  type ComputedRef,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from 'vue';

/** Defines what a dialog panel gives the parts inside it. */
export interface OverlayChromeContextValue {
  /** The id the title takes unless it carries its own. */
  readonly titleId: string;

  /** The id the description takes unless it carries its own. */
  readonly descriptionId: string;

  /** The id of the mounted title. */
  readonly labelledBy: ShallowRef<string | undefined>;

  /** The id of the mounted description. */
  readonly describedBy: ShallowRef<string | undefined>;

  /** Whether the overlay is open; false while it plays its exit, when its actions no longer run. */
  readonly open: Readonly<Ref<boolean>>;

  /** Closes the overlay and returns focus to the trigger. */
  readonly close: () => void;
}

export const overlayChromeContextKey: InjectionKey<OverlayChromeContextValue> = Symbol('wod.overlayChrome');

/** Returns the context of the enclosing dialog panel. */
export function useOverlayChromeContext(): OverlayChromeContextValue {
  const context = inject(overlayChromeContextKey, null);
  if (!context) throw new Error('A dialog part must be used inside ModalContent or DrawerContent');
  return context;
}

/** Points `target` at the calling part while it is mounted, and returns the part's id: its own, else `fallback`. */
export function useOverlayPartId(target: ShallowRef<string | undefined>, fallback: string): ComputedRef<string> {
  const attrs = useAttrs();
  const id = computed(() => (attrs.id as string | undefined) ?? fallback);

  onMounted(() => {
    target.value = id.value;
  });
  watch(id, (next) => {
    target.value = next;
  });
  onBeforeUnmount(() => {
    target.value = undefined;
  });
  return id;
}
