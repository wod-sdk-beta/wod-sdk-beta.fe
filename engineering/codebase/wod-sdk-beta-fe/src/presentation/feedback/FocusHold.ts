import { cloneVNode, defineComponent, h } from 'vue';

import { FocusScope, renderableChildren } from '../../foundation/primitives';

/** Holds keyboard focus in its one child while `isHeld`; attributes set on it, such as a `Presence` state, reach it. */
export const FocusHold = defineComponent({
  name: 'FocusHold',
  inheritAttrs: false,
  props: { isHeld: { type: Boolean, required: true } },
  setup(props, { attrs, slots }) {
    return () => {
      const [child] = renderableChildren(slots.default?.() ?? []);
      if (!child) return null;
      const content = cloneVNode(child, attrs);
      return props.isHeld
        ? h(FocusScope, { asChild: true, isTrapped: true, canLoop: true }, { default: () => content })
        : content;
    };
  },
});
