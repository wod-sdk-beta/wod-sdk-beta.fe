import { onBeforeUnmount, onMounted, type Ref } from 'vue';

/** Moves focus onto the grid's tab stop when its panel mounts with focus inside, as in a popover that opens. */
export function useGridEntryFocus(
  panel: Readonly<Ref<HTMLElement | null>>,
  grid: Readonly<Ref<HTMLElement | null>>,
): void {
  let frame = 0;
  onMounted(() => {
    /* The popover's focus trap focuses the first button of the panel on mount, so this waits a frame for it. */
    frame = requestAnimationFrame(() => {
      if (!panel.value?.contains(document.activeElement)) return;
      grid.value?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
    });
  });
  onBeforeUnmount(() => cancelAnimationFrame(frame));
}
