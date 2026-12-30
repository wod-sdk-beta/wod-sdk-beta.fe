import type { MaybeRefOrGetter } from 'vue';

import { useDismissableLayer } from '../../primitives/dismissableLayer/UseDismissableLayer';

/** Runs `handler` on Escape while this is the top open layer, so one press closes one thing. */
export function useEscape(handler: (event: KeyboardEvent) => void, isEnabled: MaybeRefOrGetter<boolean> = true): void {
  useDismissableLayer({ isEnabled, isPassthrough: true, onEscape: handler });
}
