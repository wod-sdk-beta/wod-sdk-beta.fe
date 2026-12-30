import type { ExactNumber } from '../../numbers';
/** Defines a parsed JSON value; every number is an `ExactNumber`, small integers too. */
export type LosslessJsonValue =
  null | boolean | string | ExactNumber | Array<LosslessJsonValue> | { [key: string]: LosslessJsonValue };
