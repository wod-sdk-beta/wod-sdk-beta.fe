# Logger

`createLogger({ sinks, level })` returns level methods that build a `LogRecord` and hand it to every `LogSink`.
No Vue, no fetch, no transport. Nothing is registered by default: with no sinks every call does nothing.

## No method throws

A logger is called from error paths, so a failure it raised would hide the first one. Sinks are called one by one
and their failures go to `onError`. A context with a throwing getter, a `Proxy` trap, a cycle or a great depth, and
a clock that throws, degrade to markers or a dropped record.

## Levels

- The threshold is checked before context is merged, redacted or an error serialized; only the caller's own
  arguments are evaluated below it.
- `child()` forks the context only. Sinks, redaction, `onError`, the clock and the level are the root's, so
  `setLevel` is one dial for the whole tree.
- Context merges root, child, then call site: the nearer writer wins.

## `error()`

The second argument is the error unless it is a plain object that is not error-like, as TypeScript picks the
overload. A plain `{ message }` is taken as the error, since `catch` values are `unknown`; pass `undefined` there to
log a context that has a `message` field.

## Redaction

- It runs in the logger, ahead of every sink.
- A key is lower-cased and stripped of `-` and `_`, then masked when it contains a credential fragment (`token`,
  `secret`, `password`, `authorization`, `apikey`, `cookie`, `credential`, `session`, `otp`, `signature`, `ticket`);
  another entry of `redactKeys` matches the whole name. The value is replaced whole.
- The walk copies, never mutates, and enters only arrays and plain objects, so a secret held on a class instance is
  not redacted. Past 8 levels the subtree is truncated.
- `redactUrl` scrubs user info and matching query and fragment parameters, by default the same fragments plus
  `code`, `state`, `key`, `sig`, `auth` and `jwt`.
