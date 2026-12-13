# Return URL rule

Source: [ReturnUrlExtensions.ts](ReturnUrlExtensions.ts).

One same-origin rule for every place a page is remembered across a sign-in: `createBffStrategy`,
`createRedirectStrategy`, the BFF end-session check, the bridge's expiry location, and the router's `resolveReturnUrl`,
`useReturnUrl` and route restore (`installRoutePersistence`, opt-in). A return URL is `path + search + hash`, passed whole;
the router carries it in one `returnUrl` query parameter (`buildSignInLocation`, `requireAuth`, `signInRedirect`).

## API

- `ReturnUrlExtensions.isLocal(target)` is `true` for a root-relative path and `false` for everything else: a target not
  starting with `/`, `//host`, any `\`, a C0 control character (tab, newline, NUL, ...), DEL (`0x7f`) and absolute URLs.
  A query and a hash are allowed (`/a?b=1#c`).
- `ReturnUrlExtensions.current()` reads `window.location` as `pathname + search + hash`; `/` where there is no `window`.

Callers validate with `isLocal` before they navigate or encode a return URL, including the one a custom
`buildSignInUrl` receives. The router holds no copy of the rule: `resolveReturnUrl` and a restored saved path call
`isLocal`, and an unsafe or missing `returnUrl` gives the fallback.

## Verification

[ReturnUrlExtensions.test.ts](../../../tests/unit/foundation/http/ReturnUrlExtensions.test.ts) covers accepted and
rejected targets and the location read. The strategies' use is covered by `Strategies.test.ts` and `BffStrategy.test.ts`
under `tests/unit/auth`; the router's by [ReturnUrl.dom.test.ts](../../../tests/unit/router/ReturnUrl.dom.test.ts)
(`buildSignInLocation`, `signInRedirect`, `resolveReturnUrl`, `useReturnUrl`, `requireAuth`) and the route restore by
[RoutePersistence.dom.test.ts](../../../tests/unit/router/RoutePersistence.dom.test.ts) (a tampered saved path is
refused, a restored path meets its guards).
