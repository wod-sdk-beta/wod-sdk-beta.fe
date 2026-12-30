// Intersection, mutation and resize observing: composables over Vue-free cores that never throw.

// Intersection core — Vue-free, the whole of the observation semantics
export {
  observeIntersection,
  supportsIntersectionObserver,
  type IntersectionOptions,
  type Disposer,
} from './ObserveIntersection';

// Mutation core — Vue-free, with the empty-init `TypeError` designed out
export { observeMutation, supportsMutationObserver, type MutationOptions } from './ObserveMutation';

// Many targets, ONE observer — the long-list form
export { useIntersectionObserver, type UseIntersectionObserverOptions } from './hooks/UseIntersectionObserver';

// Did the DOM under it change — for what Vue does not own
export { useMutationObserver, type UseMutationObserverOptions } from './hooks/UseMutationObserver';

export * from './hooks/UseResizeObserver';
