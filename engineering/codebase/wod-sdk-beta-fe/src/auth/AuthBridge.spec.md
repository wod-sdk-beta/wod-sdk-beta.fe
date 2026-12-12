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
`isAuthenticated(signal)` lets an abandoned navigation cancel its own wait without changing the app session.

Strategies receive cancellation signals. Superseded provider work resolves a cancelled Result even when the
strategy ignores its signal. Actual remote side effects cannot be undone by cancelling the local wait.

## Session expiry

A signed-in session expires once, on its first current 401 or on `bridge.expire(reason)`. Expiry runs the
unauthorized listeners (the provider clears strategy credentials and settles), settles a bare bridge anonymous,
invalidates `scope` — aborting in-flight requests and clearing a scoped query client — then calls each
`subscribeExpired` listener with `{ returnUrl, error }`. `returnUrl` comes from `getReturnUrl`, else the browser
location. The 401 that ended the session resolves cancelled. A 401 while signed out is swallowed; a 401 during
an unsettled first resolve settles anonymous without an expiry -- through the provider's listener, or, when no owner
listens, by the bridge itself, so waiting guards resolve `false`. `feedbackQueryErrors` never toasts a 401.

A strategy's background re-read (`AuthStrategyHost.revalidate`, see [BffStrategy.spec.md](BffStrategy.spec.md))
that finds the server session gone expires a signed-in session through the same path, so the listeners run once.

```ts
bridge.subscribeExpired(feedbackSessionExpiry()); // one neutral notice
bridge.subscribeExpired(signInRedirect(router)); // /login?returnTo=…, restored by useReturnTo()
```

## Verification

[AuthBridgeLifetime.dom.test.ts](../../tests/unit/auth/AuthBridgeLifetime.dom.test.ts) verifies identity changes,
provider replacement/disposal, cancellation and Alice→Bob late-401 integration.
[SessionExpiry.test.ts](../../tests/unit/auth/SessionExpiry.test.ts) and
[SessionExpiry.dom.test.ts](../../tests/unit/auth/SessionExpiry.dom.test.ts) verify one expiry across parallel
401s for cookie and bearer sessions, zero error toasts, one redirect and the return after sign-in.
