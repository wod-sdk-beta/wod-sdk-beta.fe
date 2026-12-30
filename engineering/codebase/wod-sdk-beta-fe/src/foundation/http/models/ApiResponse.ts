import type { ApiWarning } from './ApiWarning';

/** Defines the success envelope of every WoD API: `{ data }` with optional advisories. */
export interface ApiResponse<T> {
  /** The payload. */
  readonly data: T;
  /** Advisory findings a successful write raised without failing; read them with `decodeWarned`. */
  readonly warnings?: ReadonlyArray<ApiWarning>;
}
