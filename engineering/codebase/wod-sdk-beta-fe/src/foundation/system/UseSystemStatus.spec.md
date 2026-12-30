# System status

The frontend side of the backend SDK's status endpoint, `GET api/system/status`: which service runs and which build of
it. Source: [UseSystemStatus.ts](UseSystemStatus.ts), [DecodeSystemStatus.ts](DecodeSystemStatus.ts),
[SystemStatus.ts](SystemStatus.ts).

Public import: `import { useSystemStatus, decodeSystemStatus } from '@wod-sdk-beta/fe/foundation/system';`.

## `useSystemStatus`

```ts
const { status, failure, isPending, reload } = useSystemStatus();
```

| Option   | Type        | Default                           | Meaning            |
| -------- | ----------- | --------------------------------- | ------------------ |
| `client` | `ApiClient` | `createApiClient()`, one per call | Sends the request. |
| `path`   | `string`    | `/api/system/status`              | The status route.  |

| Returned    | Type                               | Meaning                                                    |
| ----------- | ---------------------------------- | ---------------------------------------------------------- |
| `status`    | `ShallowRef<SystemStatus \| null>` | The last status read; `null` before the first answer.      |
| `failure`   | `ShallowRef<ApiFailure \| null>`   | The failure of the last settled read; a success clears it. |
| `isPending` | `ShallowRef<boolean>`              | Whether a read is running.                                 |
| `reload()`  | `Promise<void>`                    | Reads again, aborting the read in flight.                  |

- It reads at once, and aborts the read when its scope is disposed.
- The options are read once, at the call: pass the app's client to share its base URL, headers and retry.
- The state is that of [`useAbortableResource`](../async/UseAbortableRequest.spec.md): `status` and `failure` change
  only when a read settles, so test `failure` before `status` in a template.
- A server render sends no request and renders as pending, with `status` and `failure` `null`.

## Wire shape

| Member    | Type          | Required | Meaning                                                         |
| --------- | ------------- | -------- | --------------------------------------------------------------- |
| `service` | `string`      | yes      | The service's name.                                             |
| `status`  | `string`      | yes      | `ok`; the endpoint reports identity, never readiness.           |
| `version` | `string`      | yes      | The informational version; `unknown` when nothing declares one. |
| `commit`  | `string`      | no       | The commit; `null` and absent both read as absent.              |
| `builtAt` | `IsoDateTime` | no       | When the build ran; `null` and absent both read as absent.      |

`decodeSystemStatus` reads the status bare, as the backend SDK's `MapSystemStatus` writes it, or under `data`, as a host
that wraps every response writes it. A body with no `service` of its own is read from its `data`. Anything else, a
required member missing or a member of another type, is a `protocol` failure.

A host's own facts (the endpoint's `Facts`) stay on the object, unchecked and outside the type. An app that reads one
widens the type and checks the value it reads:

```ts
const { status } = useSystemStatus();
type RigStatus = SystemStatus & { readonly localRig?: unknown };
const isLocalRig = computed(() => (status.value as RigStatus | null)?.localRig === true);
```

## Verification

[DecodeSystemStatus.test.ts](../../../tests/unit/foundation/system/DecodeSystemStatus.test.ts) covers both shapes, the
unset members, the facts and the refusals; [UseSystemStatus.dom.test.ts](../../../tests/unit/foundation/system/UseSystemStatus.dom.test.ts)
the route, the client, `reload` and failures; [UseSystemStatus.ssr.test.ts](../../../tests/unit/foundation/system/UseSystemStatus.ssr.test.ts)
the server render.
