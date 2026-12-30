import type { FunctionalComponent, VNodeChild } from 'vue';

/** Renders a node-valued prop where a template needs an element: a vnode, a list, a string, a number or nothing. */
export const NodeContent: FunctionalComponent<{ node?: VNodeChild }> = (props) => props.node;

NodeContent.props = ['node'];
