// Nests flat `{ id, parentId }` rows and walks trees; orphans and cycle members become roots.

/** One node of a built tree — the source item plus the items that named it as parent. */
export interface TreeNode<T> {
  /** The source item, by reference — never a copy, so memo comparisons against the input still hit. */
  readonly item: T;
  /** The direct children, in the order the source list listed them. Empty for a leaf. */
  readonly children: ReadonlyArray<TreeNode<T>>;
}

/** The two accessors {@link buildTree} needs to read a flat list's parent/child relation. */
export interface BuildTreeOptions<T, TId> {
  /** Reads an item's own identity. */
  readonly id: (item: T) => TId;
  /** Reads the id of an item's parent, or a nullish value when the item is a root. */
  readonly parentId: (item: T) => TId | null | undefined;
}

/**
 * Nests a flat list into roots with children, in input order, dropping no item.
 * @param items - The flat list, whose item references the result reuses.
 * @param options - The `id` and `parentId` accessors.
 * @returns The root nodes.
 */
export function buildTree<T, TId>(items: ReadonlyArray<T>, options: BuildTreeOptions<T, TId>): Array<TreeNode<T>> {
  const byId = new Map<TId, number>();
  const nodes = items.map((item, index) => {
    const key = options.id(item);
    if (!byId.has(key)) byId.set(key, index);
    return { item, children: [] as Array<TreeNode<T>> };
  });
  const parents = items.map((item) => {
    const key = options.parentId(item);
    return key === null || key === undefined ? undefined : byId.get(key);
  });
  // Each parent edge is visited once. A completed chain never needs walking again.
  const completed = new Set<number>();
  const cyclic = new Set<number>();
  for (let index = 0; index < nodes.length; index++) {
    const path: Array<number> = [];
    const positions = new Map<number, number>();
    let current: number | undefined = index;
    while (current !== undefined && !completed.has(current)) {
      const position = positions.get(current);
      if (position !== undefined) {
        for (let offset = position; offset < path.length; offset++) cyclic.add(path[offset]!);
        break;
      }
      positions.set(current, path.length);
      path.push(current);
      current = parents[current];
    }
    for (const visited of path) completed.add(visited);
  }
  const roots: Array<TreeNode<T>> = [];
  nodes.forEach((node, index) => {
    const parent = parents[index];
    if (parent === undefined || cyclic.has(index)) roots.push(node);
    else nodes[parent]!.children.push(node);
  });
  return roots;
}

/** Reads a node's children under the configured key, treating anything non-array as "no children". */
function readChildren<TNode extends object>(node: TNode, childrenKey: PropertyKey): ReadonlyArray<TNode> {
  const children = (node as Record<PropertyKey, unknown>)[childrenKey];
  return Array.isArray(children) ? (children as Array<TNode>) : [];
}

/**
 * Flattens nested nodes depth first, parent before children, visiting each node once.
 * @param nodes - The roots.
 * @param childrenKey - The property holding children, `children` by default.
 * @returns The same node objects in a new array.
 */
export function flattenTree<TNode extends object>(
  nodes: ReadonlyArray<TNode>,
  childrenKey: PropertyKey = 'children',
): Array<TNode> {
  const result: Array<TNode> = [];
  findInTree(
    nodes,
    (node) => {
      result.push(node);
      return false;
    },
    childrenKey,
  );
  return result;
}

/**
 * Finds the first node matching a predicate, depth first.
 * @param nodes - The roots.
 * @param predicate - Receives each node and its depth from 0.
 * @param childrenKey - The property holding children, `children` by default.
 * @returns The node, or `undefined`.
 */
export function findInTree<TNode extends object>(
  nodes: ReadonlyArray<TNode>,
  predicate: (node: TNode, depth: number) => boolean,
  childrenKey: PropertyKey = 'children',
): TNode | undefined {
  const visited = new Set<TNode>();
  const stack = [{ nodes, index: 0 }];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]!;
    if (frame.index >= frame.nodes.length) {
      stack.pop();
      continue;
    }
    const node = frame.nodes[frame.index++]!;
    if (visited.has(node)) continue;
    visited.add(node);
    if (predicate(node, stack.length - 1)) return node;
    stack.push({ nodes: readChildren(node, childrenKey), index: 0 });
  }
  return undefined;
}

/**
 * Rebuilds a {@link TreeNode} tree with every item mapped, keeping shape and order.
 * @param nodes - The roots.
 * @param mapFn - Produces the new item from the item and its depth.
 * @returns A new tree.
 * @throws {TypeError} When the input contains a cycle.
 */
export function mapTree<T, TResult>(
  nodes: ReadonlyArray<TreeNode<T>>,
  mapFn: (item: T, depth: number) => TResult,
): Array<TreeNode<TResult>> {
  const result: Array<TreeNode<TResult>> = [];
  const active = new Set<TreeNode<T>>();
  const stack: Array<{
    nodes: ReadonlyArray<TreeNode<T>>;
    index: number;
    output: Array<TreeNode<TResult>>;
    owner?: TreeNode<T>;
  }> = [{ nodes, index: 0, output: result }];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]!;
    if (frame.index >= frame.nodes.length) {
      if (frame.owner) active.delete(frame.owner);
      stack.pop();
      continue;
    }
    const node = frame.nodes[frame.index++]!;
    if (active.has(node)) throw new TypeError('mapTree: cyclic input is not a tree.');
    const children: Array<TreeNode<TResult>> = [];
    frame.output.push({ item: mapFn(node.item, stack.length - 1), children });
    active.add(node);
    stack.push({ nodes: node.children, index: 0, output: children, owner: node });
  }
  return result;
}
