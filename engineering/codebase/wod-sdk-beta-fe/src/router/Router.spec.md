# Router

## Behaviour

- Route persistence (`routePersistence: { storageKey }`) reopens the app at its last page when it starts at `/`, a root
  that only redirects included. The saved page is restored before the guards run, so they answer for that page and a
  sign-in returns to it. Not saved: a page opened with `returnUrl` (a stop on the way to that page) and an address only
  the catch-all answers; a saved page that no longer exists is not restored.
- `useNavigationBlocker(shouldBlock)` holds a navigation until `proceed()` or `reset()`. `proceed()` lets through that
  one navigation with its redirects, and blocks again once it settled, a failed one included. A held navigation is
  forgotten when a later one is let through because nothing blocks any more.
- `useTypedSearchParams().setValues` and the filter addresses replace the query and keep the hash. Writes made before
  the router has moved build on each other, so none is lost.
- `installDocumentMeta` writes the deepest route's `meta` over the page's own tags; a tag the page came with gets its
  own content back on a route that names none.

Verification: [RoutePersistence](../../tests/unit/router/RoutePersistence.dom.test.ts),
[NavigationBlocker](../../tests/unit/router/NavigationBlocker.dom.test.ts),
[TypedSearchParams](../../tests/unit/router/TypedSearchParams.dom.test.ts),
[DocumentMeta](../../tests/unit/router/DocumentMeta.dom.test.ts).

## Notes on `Paths.ts`

Typed path builder — the generic core of a route registry. An app declares its own `paths`
registry over `definePath` (`const paths = { project: definePath('/projects/:id'), … } as const`);
this module owns only the builder plus its inferred param types. Framework-agnostic (no vue /
vue-router imports), so it ports from the React package unchanged.

## Notes on `index.ts`

@wod-sdk-beta/fe/router — declarative routing wrapper over vue-router v4. Apps author routes
as a `RouteConfig` and pass them to `createAppRouter`; this module owns the vue-router machinery
(scroll behavior, the `*` catch-all, and the root behaviors) plus a suite of nav helpers. Apps
declare their own typed `paths` registry over the exported `definePath`.

WHAT MOVED, AND WHY. react-router hung its root behaviors off an `<AppRoot>` LAYOUT ROUTE that
rendered `<Outlet/>`; vue-router installs as a plugin, has no root element, and expresses
"on every navigation" as `afterEach`. So `<AppRoot>` is gone and its five children became router
hooks — `installDocumentTitle` · `installDocumentMeta` · `installRoutePersistence` ·
`installPageViewTracker`, plus the scroll behavior folded into `createRouter`. `createAppRouter`
installs all of them from the same options React's `AppRoot` took, so an app that only calls
`createAppRouter` sees no difference. `RouteAnnouncer` stayed a component: it owns a live region.

Guards replace loaders: a route's `guard` chain compiles onto the record, and one `beforeEach` runs every matched
record's guards on every navigation, parent first — a param change or a move between a layout's children included.
Its `handle` compiles to the record's native `meta` — `route.meta.title` reads it with no helper, and
there is no `useMatches()` to reach for.

`vue-router` is an OPTIONAL peer — this subpath carries it so every other entry stays
vue-router-free.
