// A headless upload queue with the Vue seam; it schedules and leaves transport to the consumer.

// Contract — the vocabulary every other file in the slice speaks
export { UploadRejectionReason, UploadStatus, isUploadActive, isUploadTerminal, type UploadItem } from './UploadItem';

// Transport seam — what a consumer implements, and how a failure carries its HTTP status
export { UploadHttpError, type UploadTransport, type UploadTransportContext } from './UploadTransport';

// The one built-in transport — multipart over `XMLHttpRequest`, for real upload progress
export { xhrUploadTransport, type XhrUploadTransportOptions } from './XhrUploadTransport';

// Queue — the headless scheduler
export {
  DefaultUploadConcurrency,
  createUploadQueue,
  type UploadQueue,
  type UploadQueueListener,
  type UploadQueueOptions,
  type UploadQueueState,
} from './UploadQueue';

// Vue — queue subscription primitives (explicit queue) + the component-scoped convenience
export {
  useUploadQueue,
  useUploadQueueSnapshot,
  useUploadQueueVersion,
  type UseUploadQueueControls,
} from './UseUploadQueue';
