import { createTextVNode, defineComponent, h, normalizeClass, normalizeStyle, type Slots, type VNode } from 'vue';
import { AttributeValue } from '../../dom/enums/AttributeValue';
import { Key } from '../../dom/enums/Key';
import { renderableChildren } from '../../dom/RenderableChildren';

/** Defines a bag of props and listeners merged onto a slot's child. */
export type AnyProps = Record<string, unknown>;

/** Blocks inactive activation before either slotted or component-owned handlers can run. */
export function withInactiveGuard(props: AnyProps, owner: AnyProps = props): AnyProps {
  const disabled = owner.disabled === true || owner.disabled === '';
  const inactive = disabled || owner['aria-disabled'] === true || owner['aria-disabled'] === AttributeValue.True;
  if (!inactive) return props;
  const guard =
    (name: string) =>
    (event: Event): void => {
      if (event.type.startsWith('key')) {
        const key = (event as KeyboardEvent).key;
        if (key !== Key.Enter && key !== Key.Space) {
          for (const handler of toHandlers(props[name])) (handler as (event: Event) => void)(event);
          return;
        }
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    };
  return {
    ...props,
    'aria-disabled': true,
    ...(disabled ? { disabled: true, tabindex: -1 } : {}),
    onClickCapture: guard('onClickCapture'),
    onAuxclickCapture: guard('onAuxclickCapture'),
    onDblclickCapture: guard('onDblclickCapture'),
    onPointerdownCapture: guard('onPointerdownCapture'),
    onKeydownCapture: guard('onKeydownCapture'),
    onKeyupCapture: guard('onKeyupCapture'),
  };
}

/** One listener prop may hold several handlers, so both sides are normalized before chaining. */
function toHandlers(value: unknown): ReadonlyArray<unknown> {
  if (Array.isArray(value)) return value.filter((handler) => typeof handler === 'function');
  return typeof value === 'function' ? [value] : [];
}

/** Merges slot props into the child's: classes join, child style wins, listeners run child first. */
export function mergeProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
  const merged: AnyProps = { ...childProps };
  for (const key of Object.keys(slotProps)) {
    const slotVal = slotProps[key];
    const childVal = childProps[key];
    if (key === 'class') {
      merged.class = normalizeClass([slotVal, childVal]);
    } else if (key === 'style') {
      // `normalizeStyle` merges left → right, so the child's declarations land last.
      merged.style = normalizeStyle([slotVal, childVal]);
    } else if (/^on[A-Z]/.test(key)) {
      const slotFns = toHandlers(slotVal);
      const childFns = toHandlers(childVal);
      if (slotFns.length > 0 && childFns.length > 0) {
        merged[key] = [...childFns, ...slotFns];
      } else if (slotFns.length > 0) {
        merged[key] = slotVal;
      }
    } else if (childVal === undefined) {
      merged[key] = slotVal;
    }
  }
  // Inactive ownership cannot be overridden by a child's props or listener order.
  return withInactiveGuard(merged, slotProps);
}

/** A component vnode (as opposed to an intrinsic tag) — its children are a slots object, not an array. */
function isComponentVNode(vnode: VNode): boolean {
  return typeof vnode.type !== 'string';
}

/** The vnodes a target already renders, whether it holds text, an array, or slots. */
function ownChildren(vnode: VNode): Array<VNode> {
  const { children } = vnode;
  if (children === null || children === undefined) return [];
  if (typeof children === 'string') return [createTextVNode(children)];
  if (Array.isArray(children)) return renderableChildren(children);
  const defaultSlot = (children as Slots).default;
  return typeof defaultSlot === 'function' ? renderableChildren(defaultSlot()) : [];
}

/** Builds a new vnode, since `cloneVNode` would merge class and listeners a second time. */
function rebuild(target: VNode, props: AnyProps, children: unknown): VNode {
  const rebuilt = h(target.type as never, props, children as never);
  rebuilt.ref = target.ref;
  rebuilt.key = target.key;
  // Kept from the child vnode, or directives, transitions and scoped CSS are lost.
  rebuilt.dirs = target.dirs;
  rebuilt.transition = target.transition;
  rebuilt.scopeId = target.scopeId;
  if ('slotScopeIds' in target) Object.assign(rebuilt, { slotScopeIds: target.slotScopeIds });
  return rebuilt;
}

/** `<Slottable>` takes no props — the merge target arrives through its default slot. */
export type SlottableProps = Record<string, never>;

/** Marks the merge target when a slot renders content around the consumer's element. */
export const Slottable = defineComponent({
  name: 'Slottable',
  setup(_props, { slots }) {
    return () => slots.default?.() ?? null;
  },
});

/** Merges `slotProps` into the slot's target element, or returns `null` without one. */
export function renderSlotClone(slotProps: AnyProps, slots: Slots): VNode | null {
  const children = renderableChildren(slots.default?.());
  const slottable = children.find((child) => child.type === Slottable);

  if (slottable) {
    // The `<Slottable>`'s own child is the real merge target (e.g. a RouterLink).
    const target = ownChildren(slottable)[0];
    if (!target) return null;
    // Swaps the `<Slottable>` placeholder for the target's children, keeping its siblings around them.
    const targetChildren = ownChildren(target);
    const newChildren = children.flatMap((child) => (child === slottable ? targetChildren : [child]));
    const merged = mergeProps(slotProps, (target.props ?? {}) as AnyProps);
    return rebuild(target, merged, isComponentVNode(target) ? { default: () => newChildren } : newChildren);
  }

  const child = children[0];
  if (!child) return null;
  const merged = mergeProps(slotProps, (child.props ?? {}) as AnyProps);
  // Passes the child's children through, so a component keeps its named slots.
  return rebuild(child, merged, child.children as Array<VNode> | Slots | string);
}

/* There is no `Slot` component, since `<slot>` is reserved; use `<Primitive as-child>`. */
