import type { ShallowRef } from 'vue';

import { useAbortableResource } from '../async/UseAbortableResource';
import type { ApiFailure } from '../http/ApiFailure';
import { createApiClient, type ApiClient } from '../http/CreateApiClient';
import { decodeSystemStatus } from './DecodeSystemStatus';
import type { SystemStatus } from './SystemStatus';

/** The route the backend's status endpoint answers on by default. */
const DefaultStatusPath = '/api/system/status';

/** Defines the options of `useSystemStatus`. */
export interface UseSystemStatusOptions {
  /** The client that sends the request; one with the default options when left out. */
  readonly client?: ApiClient;

  /** The path of the status endpoint. Default `/api/system/status`. */
  readonly path?: string;
}

/** The reactive state of the backend's status. */
export interface SystemStatusResource {
  /** The last status read, kept through a later failure; `null` before the first answer. */
  readonly status: Readonly<ShallowRef<SystemStatus | null>>;

  /** The failure of the last settled read, kept while the next one runs; a success sets it back to `null`. */
  readonly failure: Readonly<ShallowRef<ApiFailure | null>>;

  /** Whether a read is still running. */
  readonly isPending: Readonly<ShallowRef<boolean>>;

  /** Reads the status again and resolves when that read settles. */
  readonly reload: () => Promise<void>;
}

/** Reads the backend's status at once and on `reload`, aborted on disposal; a server render sends no request. */
export function useSystemStatus({
  client = createApiClient(),
  path = DefaultStatusPath,
}: UseSystemStatusOptions = {}): SystemStatusResource {
  const { value, failure, isPending, reload } = useAbortableResource(null, (_source, signal) =>
    client.get(path, { signal, unwrap: false, decode: decodeSystemStatus }),
  );
  return { status: value, failure, isPending, reload };
}
