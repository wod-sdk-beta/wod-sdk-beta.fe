/** Defines an advisory finding a successful write returns beside its data. */
export interface ApiWarning {
  /** The field path the finding concerns, such as `rules[0].content.url`. */
  readonly property: string;
  /** The display-safe message. */
  readonly message: string;
  /** The stable finding code. */
  readonly code: string;
  /** The server's severity word; `warning` when absent. */
  readonly severity: string;
}

/** Defines a decoded success with the advisory warnings of its envelope. */
export interface ApiWarned<T> {
  /** The decoded data. */
  readonly data: T;
  /** The advisory findings; empty when the envelope carried none. */
  readonly warnings: ReadonlyArray<ApiWarning>;
}
