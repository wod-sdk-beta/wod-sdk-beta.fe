/** `Node.ELEMENT_NODE`, as a number so a server needs no `Node`. */
const ElementNode = 1;

/** `Node.TEXT_NODE`. */
const TextNode = 3;

/** Checks for an element without `instanceof`, which a server cannot answer. */
function isHtmlElement(value: unknown): value is HTMLElement {
  return typeof value === 'object' && value !== null && (value as Node).nodeType === ElementNode && 'style' in value;
}

/** Checks for a fragment's start anchor, the empty text node Vue opens it with. */
function isFragmentAnchor(value: unknown): value is Node {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Node).nodeType === TextNode &&
    (value as Node).textContent === ''
  );
}

/** Returns a fragment's first element, stopping at its end anchor so no sibling is borrowed. */
function firstElementFrom(anchor: Node): HTMLElement | null {
  let node = anchor.nextSibling;
  while (node) {
    if (isHtmlElement(node)) return node;
    if (node.nodeType === TextNode && node.textContent === '') return null;
    node = node.nextSibling;
  }
  return null;
}

/**
 * Returns the root element behind a template ref: an element, a node or a component's `$el`.
 *
 * @remarks A fragment component's `$el` is its start anchor, so the element after it is taken.
 */
export function resolveElement(value: unknown): HTMLElement | null {
  if (isHtmlElement(value)) return value;
  if (isFragmentAnchor(value)) return firstElementFrom(value);
  if (typeof value !== 'object' || value === null) return null;
  const root = (value as { $el?: unknown }).$el;
  if (isHtmlElement(root)) return root;
  return isFragmentAnchor(root) ? firstElementFrom(root) : null;
}
