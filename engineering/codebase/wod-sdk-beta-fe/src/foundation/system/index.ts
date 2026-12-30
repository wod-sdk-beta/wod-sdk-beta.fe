// The backend's status endpoint: its wire shape, the decoder of its body and the hook that reads it.
export type { SystemStatus } from './SystemStatus';
export { decodeSystemStatus } from './DecodeSystemStatus';
export { useSystemStatus, type SystemStatusResource, type UseSystemStatusOptions } from './UseSystemStatus';
