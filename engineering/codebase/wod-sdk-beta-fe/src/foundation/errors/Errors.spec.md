# Errors contract

- Nothing in the capability throws: every function is called from a `catch` block, where a second failure hides the
  first. Inputs are hostile (a throwing getter or `Proxy` trap, a circular `cause`, an unserializable structure), so
  property reads and `instanceof` are guarded and each entry point has a last resort.
- Dependency-free: no Vue, no fetch, no HTTP vocabulary.
- API errors stay in `foundation/http` (`ApiError`, `ProblemDetails`, `fieldErrors`). `ResponseEnvelope.toError` there
  builds an `ApiError` from a response; `toError` here normalizes an already caught value.
- A `cause` walk tracks links by identity and stops at `DefaultMaxCauseDepth`. Truncation is silent.
- `readErrorStatus(value)` is the one reader of a numeric `status`, for retry decisions: structural, so an `ApiError`, an
  `UploadHttpError` and a plain `{ status: 503 }` read alike, and `0` stands for none.
