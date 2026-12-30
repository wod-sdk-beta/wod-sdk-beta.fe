# App session ownership

Source: [AuthBridge.ts](AuthBridge.ts), [AuthProvider.vue](providers/AuthProvider.vue).

Create one bridge per app/SSR request. Pass `bridge.scope` to HTTP and query clients, and
`bridge.onUnauthorized` to HTTP. The originating request snapshot prevents a stale 401 from logging out
a replacement identity. Supplying only the callback cannot identify the originating session.

`getIdentity(user)` is required and returns a stable user-and-tenant key, a `string | number` compared by value:
a re-read user with the same key keeps the scope -- its caches and in-flight writes -- and another key or a
sign-out invalidates it once. Anonymous→authenticated, identity switch and logout invalidate exactly once.
Resolving/refreshing preserves the prior identity until the result settles.
Provider replacement/teardown also invalidates pending work; old provider leases cannot publish or detach successors.

The owner lease is the only writer: `bridge.attach()` returns the `AuthBridgeOwner`, the one way to publish a
session. `AuthProvider` attaches itself; an app without a provider calls `attach()` once and publishes through the
owner. A newer `attach()` replaces the previous owner, whose publish and detach then do nothing.
Unmounting a provider settles unresolved authentication guards as false and removes its authenticated snapshot.
`isAuthenticated(signal)` lets an abandoned navigation cancel its own wait without changing the app session: the
router's `requireAuth(bridge)` passes the bridge as its gate and hands it each navigation's signal, so a superseded
navigation ends its wait (answered `false`, which the router's guard engine does not read as signed out).

Strategies receive cancellation signals. Superseded provider work resolves a cancelled Result even when the
strategy ignores its signal. Actual remote side effects cannot be undone by cancelling the local wait.

## Session expiry

A signed-in session expires once, on its first current 401 or on `bridge.expire(reason)`. Expiry runs the
unauthorized listeners (the provider clears strategy credentials and settles), settles a bare bridge anonymous,
invalidates `scope` — aborting in-flight requests and clearing a scoped query client — then calls each
`subscribeExpired` listener with `{ returnUrl, error }`. `returnUrl` comes from `getReturnUrl`, else
`ReturnUrlExtensions.current()` (the browser's `path + search + hash`, `/` without a browser; see
[ReturnUrlExtensions.spec.md](../foundation/http/ReturnUrlExtensions.spec.md)). The 401 that ended the session resolves
cancelled. A 401 while signed out is swallowed; a 401 during
an unsettled first resolve settles anonymous without an expiry -- through the provider's listener, or, when no owner
listens, by the bridge itself, so waiting guards resolve `false`. `feedbackQueryErrors` never toasts a 401.

A strategy's background re-read (`AuthStrategyHost.revalidate`, see [BffStrategy.spec.md](BffStrategy.spec.md))
that finds the server session gone expires a signed-in session through the same path, so the listeners run once.
`revalidate({ onSignedOut: SignedOutAction.Settle })` is the one exception: it ends the session quietly -- anonymous,
scope invalidated, no listener -- for a sign-out another tab already made. A read joining one in flight upgrades it
to `Settle`; `Expire` is the default and never downgrades it.

## Session reads

`refresh()` keeps a settled session on screen while the read runs; from `unknown` it goes through `resolving`. The
read's outcome decides the session, the same for `refresh()` and a background re-read:

| Outcome | From `unknown` / `resolving` | From a settled session |
| --- | --- | --- |
| a user | `authenticated`, `failure` cleared | `authenticated` with the new user, `failure` cleared |
| no user | `anonymous`, `failure` cleared | signed in: one expiry (`Settle`: quiet flip); signed out: unchanged |
| `forbidden` | `anonymous`, `failure` set, `onResolveError` | `anonymous` with no expiry, `failure` set, `onResolveError` |
| another expected failure | `anonymous`, `failure` set, `onResolveError` | session kept, `failure` set, `onResolveError` |
| `cancelled` | `anonymous`, no `failure`, no report | unchanged |

`AuthApi.failure` is the last read's expected failure (`null` after a read that succeeded; cleared by a sign-in that
returns a user, `signOut`, `setUser` and an expiry); `AuthApi.isDenied` is `failure` of type `forbidden`. Denied is a
reason, not a state: the status stays `anonymous`, so the bridge, the scope, guards and waiters treat it as signed out.
A first read cancelled by its own strategy settles `anonymous` (not left `resolving`).

A sign-in or sign-out in flight is never cancelled by a read nobody asked for: a background re-read resolves cancelled,
and the mount read waits, then runs only while the session is still `unknown`. An explicit `refresh()` supersedes it.

An observer that changes the session while it is being told of a change (a bridge listener, `onSessionChange`, a
strategy's listener) leaves the newest snapshot last for the others, which may never see the one it replaced. One that
throws keeps the change from no other observer.

A sign-out answered `unauthorized` resolves ok, whatever the strategy: the server session was already gone. Any other
failure is returned, and the state flips to `anonymous` either way.

```ts
bridge.subscribeExpired(feedbackSessionExpiry()); // one neutral notice
bridge.subscribeExpired(signInRedirect(router)); // /sign-in?returnUrl=…, hash included, restored by useReturnUrl()
```

`signInRedirect(router, signInPath = '/sign-in')` reads the router's own location (`fullPath`: path, search and hash)
instead of the listener's `returnUrl`, so a base path and memory history stay correct, and does nothing while the
router is on the sign-in page. `requireAuth(gate, signInPath)` builds its redirect the same way
(`buildSignInLocation`); the router runs it, like every guard, before each navigation that matches its route or a
child, so a layout guard sees a sign-out on the next link. Both use the
router's `returnUrl` parameter, read back by `resolveReturnUrl` and `useReturnUrl` under the same
`ReturnUrlExtensions.isLocal` rule as the strategies.

## Verification

[AuthBridgeLifetime.dom.test.ts](../../tests/unit/auth/AuthBridgeLifetime.dom.test.ts) verifies identity changes,
provider replacement/disposal, cancellation and Alice→Bob late-401 integration.
[AuthRefresh.dom.test.ts](../../tests/unit/auth/AuthRefresh.dom.test.ts) (quiet refresh, `failure`, `isDenied`) and
[SignOutUnauthorized.dom.test.ts](../../tests/unit/auth/SignOutUnauthorized.dom.test.ts) (the sign-out rule) verify the
session reads.
[SessionExpiry.test.ts](../../tests/unit/auth/SessionExpiry.test.ts) and
[SessionExpiry.dom.test.ts](../../tests/unit/auth/SessionExpiry.dom.test.ts) verify one expiry across parallel
401s for cookie and bearer sessions, zero error toasts, one redirect and the return after sign-in.

## Notes on `BffSessionSync.ts`

Connects a BFF strategy to its provider for the life of a mounted app:

- Tab sync: a sign-in here tells the other tabs, a sign-out or expiry here tells them, and a tab that hears a hint
  re-reads `GET /api/identity/session`. A peer's sign-out settles this tab anonymous, quietly; a peer's expiry
  expires it too. The hint carries no identity; a tab applying one never announces, so two tabs cannot ping-pong.
- Refresh: one timer per `expiresAt` fires at most twice (`lead`, then `expiry`) and never again for the same
  value, so a server that does not extend its session cannot make it loop; a new `expiresAt` earns a new pair, and
  `minIntervalMs` floors the pace. A failed refresh retries with doubling delay and stops after `maxRetries`.
- Wake: a focus or visibility change re-reads a session older than `staleAfterMs`, signed in or out.

## Notes on `index.ts`

@wod-sdk-beta/fe/auth — headless session client over the WoD backend identity baseline.
`AuthProvider` owns the session state machine (unknown → resolving → authenticated | anonymous):
me-resolve on mount (deduped through a shared in-flight promise), signIn / signOut / refresh /
setUser actions, generic `TUser` typing. `createAuthBridge({ getIdentity })` is the app-owned hub for the
non-Vue seams — the provider (or an app's own `bridge.attach()`) is its one writer; feed `bridge.scope` and
`bridge.onUnauthorized` to `createApiClient` so a 401 flips the session, and
the bridge itself to the router's `requireAuth(bridge)` guard so protected routes await the
resolve before redirecting. A signed-in session's first 401 (or `bridge.expire()`) expires it once:
anonymous, scope invalidated, then `bridge.subscribeExpired` listeners route to sign-in.
Strategies cover the four evidenced product shapes: cookie
me-resolve (wheelhouse, smart-qr incl. guest/`isAnonymous`), in-memory bearer (secrets-vault —
`getAuthToken` feeds `createApiClient`), external OAuth redirect (wheelhouse sign-in), and a BFF session
(`createBffStrategy`: session read, CSRF through `createApiClient({ antiforgery })`, sign-in/out through the
BFF routes, cross-tab sync and a refresh before `expiresAt`; see `BffStrategy.spec.md`). This
subpath carries NO peer dependency (plain Vue + `foundation/http` types) and NO UI — gates,
splash screens, and sign-in pages stay app-side. The router's `signInRedirect(router)` listener sends an expiry to
`/sign-in?returnUrl=…` (hash included) and `useReturnUrl()` reads it back on the sign-in page.

PORT NOTES:

- `useAuth()` returns the same `AuthApi` shape as React, but its six state members (status, user,
  isAuthenticated, isPending, isDenied, failure) are reactive GETTERS over the provider's session ref.
  Read them off the object; destructuring snapshots.
- The me-resolve runs from `onMounted`, so it never fires under SSR — the Vue equivalent of
  React's mount effect, and the reason no browser-global guard is needed here.
- The router's `requireAuth(bridge)` takes the bridge itself as its gate (`isAuthenticated(signal)`).
  The bridge is framework-free.
