import { defineComponent, h, type PropType } from 'vue';
import type { ElementType } from '../../dom/Polymorphic';
import { renderSlotClone, withInactiveGuard, type AnyProps } from './Slot';

/** Defines what a primitive renders as. */
export interface PrimitiveProps {
  /** The element or component to render. Default `'div'`. Ignored when `asChild`. */
  readonly as?: ElementType;

  /** Renders the single slot child in place of `as`, merging class, listeners and attributes onto it. */
  readonly asChild?: boolean;
}

/** A polymorphic element that collapses into its own child when `asChild` is set. */
export const Primitive = defineComponent({
  name: 'Primitive',
  inheritAttrs: false,
  props: {
    as: { type: [String, Object, Function] as PropType<ElementType>, default: 'div' },
    asChild: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots }) {
    return () => {
      if (props.asChild) return renderSlotClone(attrs as AnyProps, slots);
      const guardedAttrs = withInactiveGuard(attrs as AnyProps);
      // A component takes the slots object so named slots survive; a tag takes the vnode array.
      return typeof props.as === 'string'
        ? h(props.as, guardedAttrs, slots.default?.())
        : h(props.as as never, guardedAttrs, slots as never);
    };
  },
});
