import type { IsoDateTime } from '../http/models/DateBrands';

/** Defines what the backend's status endpoint answers: which service runs and which build of it. */
export interface SystemStatus {
  /** The name of the service. */
  readonly service: string;

  /** `ok` while the service answers. */
  readonly status: string;

  /** The informational version of the running build; `unknown` when it declares none. */
  readonly version: string;

  /** The commit the build came from; absent when unknown. */
  readonly commit?: string;

  /** When the build ran; absent when unknown. */
  readonly builtAt?: IsoDateTime;
}
