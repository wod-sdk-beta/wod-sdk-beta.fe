// Pure, immutable operations over arrays, keyed collections and trees, with no sorting of its own.

// Arrays — order-preserving list operations, positional edits, and the reorder that pairs with `gestures`
export {
  chunk,
  groupBy,
  insertAt,
  move,
  partition,
  range,
  removeAt,
  replaceAt,
  toggleItem,
  unique,
  unzip,
  zip,
} from './Arrays';

// Windows — the few items around the current one in a longer series, as dots, strips and trails draw them
export { slidingWindowOf, type SlidingWindow } from './SlidingWindow';

// Set relations over arrays — arrays in, arrays out, order defined by the first argument
export { difference, intersection, symmetricDifference, union } from './SetOps';

// Keyed collections — list to lookup, and reshaping a lookup without mutating it
export { entriesToRecord, invertRecord, keyBy, mapValues, omitKeys, pickKeys, recordToEntries } from './Records';

// Structural equality — the three memo-boundary comparisons, cheapest first
export { arrayShallowEqual, deepEqual, shallowEqual } from './Comparison';

// Trees — flat `{ id, parentId }` list to nested nodes, plus the walks over one
export { buildTree, findInTree, flattenTree, mapTree, type BuildTreeOptions, type TreeNode } from './Tree';

export { Equality, type EqualityComparer } from './Equality';
