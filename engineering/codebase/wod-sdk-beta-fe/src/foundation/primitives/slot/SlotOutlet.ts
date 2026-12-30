import { renderSlot, type FunctionalComponent, type Slot, type VNodeChild } from 'vue';

/** A slot as a component's `defineSlots` declares it. */
export type PassedSlot = (props: never) => unknown;

/** Defines props for a `SlotOutlet`. */
export interface SlotOutletProps {
  /** The owner's slot, `undefined` while it has none. */
  readonly outlet?: PassedSlot;

  /** What the slot is called with; nothing without it. */
  readonly args?: Readonly<Record<string, unknown>>;

  /** Renders while the slot is absent or renders nothing. */
  readonly fallback?: () => VNodeChild;
}

/** Renders a slot handed down as a prop, as `<slot>` would, drawn again only for what it gets and what it reads. */
export const SlotOutlet: FunctionalComponent<SlotOutletProps> = ({ outlet, args, fallback }) =>
  renderSlot({ default: outlet as Slot | undefined }, 'default', args, fallback && (() => [fallback()]));
SlotOutlet.props = ['outlet', 'args', 'fallback'];
