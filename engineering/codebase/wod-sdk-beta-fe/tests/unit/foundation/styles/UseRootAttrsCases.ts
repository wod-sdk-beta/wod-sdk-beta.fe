import { defineComponent, h } from 'vue';
import { useRootAttrs, type RootAttrs } from '@src/foundation/styles';

/** The keys the root fixture binds itself. */
const OwnedKeys = ['title', 'onDblclick'] as const;

/** An `inheritAttrs: false` root that takes both bindings; `onSplit` hands them to the test. */
export const AttrsRoot = defineComponent({
  inheritAttrs: false,
  props: { isWide: Boolean, onSplit: { type: Function, default: undefined } },
  setup(props) {
    const split: RootAttrs = useRootAttrs(() => ['px-2 text-sm', props.isWide && 'w-full'], OwnedKeys);
    props.onSplit?.(split);
    return () => h('div', { ...split.rest.value, class: split.classes.value });
  },
});

/** A component whose wrapper takes the class while an inner control takes the rest. */
export const AttrsWrapper = defineComponent({
  inheritAttrs: false,
  setup() {
    const { classes, rest } = useRootAttrs(() => 'relative');
    return () => h('label', { class: classes.value }, [h('input', rest.value)]);
  },
});

/** A component with no classes of its own and no owned keys. */
export const AttrsBare = defineComponent({
  inheritAttrs: false,
  setup() {
    const { classes, rest } = useRootAttrs();
    return () => h('span', { ...rest.value, class: classes.value });
  },
});
