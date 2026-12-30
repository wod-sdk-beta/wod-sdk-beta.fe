import { Comment, Fragment, Text, type VNode, type VNodeArrayChildren } from 'vue';

/** A whitespace-only text vnode — the compiler emits these between elements; none is an element. */
function isBlankText(vnode: VNode): boolean {
  return vnode.type === Text && typeof vnode.children === 'string' && vnode.children.trim() === '';
}

/** Flattens fragments and drops comments, to find the elements that render. */
export function renderableChildren(nodes: VNodeArrayChildren | undefined): Array<VNode> {
  const flattened: Array<VNode> = [];
  for (const node of nodes ?? []) {
    if (node === null || node === undefined || typeof node === 'boolean') continue;
    if (Array.isArray(node)) {
      flattened.push(...renderableChildren(node));
      continue;
    }
    const vnode = node as VNode;
    if (vnode.type === Fragment) {
      flattened.push(...renderableChildren(Array.isArray(vnode.children) ? vnode.children : undefined));
      continue;
    }
    if (vnode.type === Comment || isBlankText(vnode)) continue;
    flattened.push(vnode);
  }
  return flattened;
}
