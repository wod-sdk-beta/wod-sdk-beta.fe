// Headless windowing and paged loading for long lists, over a `ScrollViewport` or any scroller.

export {
  buildMeasurements,
  findIndexAtOffset,
  findIndexByOffsetAccessor,
  itemOffset,
  itemSize,
  measurementsTotalSize,
  EmptyMeasurements,
  type Measurements,
} from './Measurements';

export {
  computeRange,
  computeScrollOffset,
  DefaultOverscan,
  EmptyRange,
  type ComputeRangeOptions,
  type ComputeScrollOffsetOptions,
  ScrollAlignment,
  type VirtualRange,
} from './Windowing';

export { useVirtualList, type UseVirtualListOptions, type VirtualItem, type VirtualList } from './UseVirtualList';
export {
  continuationSize,
  useAdaptiveWindow,
  MaxKeptWindowItems,
  type AdaptiveRange,
  type AdaptiveWindow,
  type UseAdaptiveWindowOptions,
} from './UseAdaptiveWindow';

export {
  LoadMoreLayout,
  LoadMoreState,
  type DataRegionBinding,
  type LoadMorePage,
  LoadMorePhase,
  type LoadMoreRequest,
  type LoadMoreRow,
  type LoadMoreSnapshot,
  type LoadMoreSource,
  type LoadMoreWindow,
  type PageSizeBounds,
} from './LoadMoreModels';
export { clampPageSizes, cursorPaging, offsetPaging } from './LoadMorePaging';
export { LoadMorePageExtensions } from './LoadMorePageExtensions';
export { LoadMoreStateExtensions } from './LoadMoreStateExtensions';
export { DefaultPageSizes, loadMoreQueryKey, useLoadMore, type LoadMore, type UseLoadMoreOptions } from './UseLoadMore';

export {
  useAdaptiveList,
  type AdaptiveList,
  type AdaptiveListPage,
  type UseAdaptiveListOptions,
} from './UseAdaptiveList';
