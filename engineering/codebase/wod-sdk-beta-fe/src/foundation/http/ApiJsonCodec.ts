import type { Result } from '../results';

/** Defines a JSON codec that runs in place of native JSON, ahead of any number conversion. */
export interface ApiJsonCodec {
  /** Reads text; a failed result is a `protocol` failure, a thrown bug propagates. */
  readonly parse: (text: string) => Result<unknown, unknown>;
  /** Writes a body; a failed result is a `validation` failure and nothing is sent. */
  readonly stringify: (value: unknown) => Result<string, unknown>;
}
