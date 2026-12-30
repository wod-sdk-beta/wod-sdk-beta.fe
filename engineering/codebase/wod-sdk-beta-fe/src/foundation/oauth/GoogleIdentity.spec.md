# Google Identity ownership

Source: [GoogleIdentity.ts](GoogleIdentity.ts).

Call `provideGoogleIdentity({ clientId, onCredential, onError, autoSelect, cancelOnTapOutside })` once in an
ancestor component setup. Descendants call injection-only `useGoogleIdentity()` or render `GoogleSignInButton`.
Buttons own appearance; the provider owns script loading, initialization and credential delivery.

GIS exposes one initialization/callback configuration per browser document. A competing live owner reports
failure rather than silently overwriting the existing callback. Multiple buttons under one owner initialize
once, and again only when `clientId`, `autoSelect` or `cancelOnTapOutside` answers another value. Provider disposal releases ownership; obsolete configuration and disposed callbacks deliver no tokens.
The owner remains app-local during SSR and loads only once the client is ready (`onClientReady`: after mount in a
component, at once in an `effectScope`). A missing client ID renders nothing.
Script failures and a bounded load timeout clear the loader cache for a later attempt.

The loader removes a `<script>` tag only when it created the tag. A tag the host page added is awaited and left in
the document on a failure, a timeout or a load without `accounts.id`; the loader remembers it as failed, so a retry
creates a tag of its own rather than waiting on one that cannot fire again. `loadGoogleIdentity({ nonce })` and
`provideGoogleIdentity({ nonce })` set the CSP nonce on the tag the loader creates, for a page with a strict
`script-src`; a host's own tag carries the host's nonce.

The owner emits an ID token, not an authenticated session. Products verify credentials server-side and pass
verified user state into auth. `disableAutoSelect()` remains explicit at signout.

[GoogleIdentity.dom.test.ts](../../../tests/unit/foundation/oauth/GoogleIdentity.dom.test.ts) verifies loader retry
and stale callbacks; [GoogleIdentityScripts.dom.test.ts](../../../tests/unit/foundation/oauth/GoogleIdentityScripts.dom.test.ts)
verifies script-tag ownership and the nonce; [GoogleSignInButton.dom.test.ts](../../../tests/unit/presentation/actions/GoogleSignInButton.dom.test.ts)
verifies shared ownership, appearance, conflicting owners and disposal.
