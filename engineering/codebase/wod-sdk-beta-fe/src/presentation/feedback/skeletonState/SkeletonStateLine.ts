import { Text, defineComponent, h, type PropType, type VNode } from 'vue';
import { HtmlElement } from '../../../foundation/dom';
import { renderableChildren } from '../../../foundation/primitives';
import { cn, CssExtensions, type SizeValue } from '../../../foundation/styles';
import { skeletonLineClass, type SkeletonStateAnimation } from './SkeletonState.variants';
import { useSkeletonStateGroup } from './SkeletonStateContext';

/** @internal The bar an empty value draws, so a placeholder row still reads as text. */
const EmptyLineWidth = '8em';

/** @internal Whether a rendered child tree holds a component — which then draws its own skeleton. */
function hasComponent(node: VNode): boolean {
  if (typeof node.type === 'object' || typeof node.type === 'function') return true;
  return Array.isArray(node.children) && renderableChildren(node.children).some(hasComponent);
}

/** @internal The phrasing elements a line bar can wrap without breaking its line boxes. */
const InlineTags: ReadonlySet<string> = new Set(
  'a abbr b bdi bdo br cite code data del dfn em i ins kbd mark q s samp small span strong sub sup time u var wbr'.split(
    ' ',
  ),
);

/** @internal Whether a rendered child tree is plain inline text — else it holds an icon, an image or a component. */
function isInlineText(node: VNode): boolean {
  if (node.type === Text) return true;
  if (typeof node.type !== 'string' || !InlineTags.has(node.type)) return false;
  if (typeof node.children === 'string' || node.children === null) return true;
  return Array.isArray(node.children) && renderableChildren(node.children).every(isInlineText);
}

/** @internal Renders its content, or in skeleton mode one bar per line box; a render function reads vnodes. */
export const SkeletonStateLine = defineComponent({
  name: 'SkeletonStateLine',
  props: {
    /** Whether the content renders as its placeholder. */
    isSkeleton: { type: Boolean, required: true },
    /** The bar's width, any CSS length or a number of px; replaces the content's own width. */
    width: { type: [String, Number] as PropType<SizeValue>, default: undefined },
    /** Whether the content always becomes one bar; `false` leaves content holding components as it is. */
    isText: { type: Boolean, default: true },
    /** How the bar moves; defaults to the nearest region's animation. */
    animation: { type: String as PropType<SkeletonStateAnimation>, default: undefined },
  },
  setup(props, { slots }) {
    const group = useSkeletonStateGroup();
    return () => {
      const nodes = slots.default?.();
      if (!props.isSkeleton) return nodes;
      const children = renderableChildren(nodes);
      if (!props.isText && children.some(hasComponent)) return nodes;
      const isFixed = props.width !== undefined || children.length === 0;
      /* A line bar cannot wrap an icon, so such content becomes one box laid out like it, keeping its height. */
      const isGlyph = !isFixed && !children.every(isInlineText);
      return h(
        HtmlElement.Span,
        {
          'aria-hidden': 'true',
          'data-skeleton-line': '',
          class: cn(
            skeletonLineClass(props.animation ?? group?.animation.value),
            isGlyph && 'inline-flex items-center align-middle [gap:inherit]',
          ),
          style: isFixed ? { paddingInlineEnd: CssExtensions.toCss(props.width ?? EmptyLineWidth) } : undefined,
        },
        isFixed ? ' ' : nodes,
      );
    };
  },
});
