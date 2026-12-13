import type { ScreenFailure } from './models/ScreenFailure';

export type { ScreenFailure } from './models/ScreenFailure';
export type { ScreenRequestResult } from './models/ScreenRequestResult';

/** Every outcome of a {@link ScreenRequestResult}: `ok`, or the failure's `code` — for a consumer's own copy map. */
export type ScreenStatus = 'ok' | ScreenFailure['code'];
