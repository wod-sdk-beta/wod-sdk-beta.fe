import {
  AuthStatus,
  SignedOutAction,
  createAuthBridge,
  type AuthApi,
  type AuthStrategyHost,
  type BffAuthApi,
} from '@src/auth';
import type { AppError } from '@src/foundation/results';
import * as router from '@src/router';
import {
  buildSignInLocation,
  clearPersistedRoute,
  createAppRouter,
  requireAuth,
  resolveReturnUrl,
  signInRedirect,
  useReturnUrl,
  type AuthGate,
  type GuardContext,
  type ReturnUrlSource,
} from '@src/router';

/* Compiled by vue-tsc (`pnpm typecheck`): the F4 app-layer API. Each `@ts-expect-error` marks an API the SDK dropped;
   an unused directive means it came back. */

/* The query layer ships no persistence and no devtools mount: re-exporting a removed name must fail to compile. */
// @ts-expect-error `setupQueryPersistence` is gone: an app that wants a persisted cache owns that writer
export { setupQueryPersistence } from '@src/query';
// @ts-expect-error `QueryDevtools` is gone: an app mounts `VueQueryDevtools` itself, behind `import.meta.env.DEV`
export { QueryDevtools } from '@src/query';
// @ts-expect-error `SetupQueryPersistenceOptions` went with `setupQueryPersistence`
export type { SetupQueryPersistenceOptions } from '@src/query';
// @ts-expect-error `QueryPersistenceHandle` went with `setupQueryPersistence`
export type { QueryPersistenceHandle } from '@src/query';
// @ts-expect-error `QueryDevtoolsProps` went with `QueryDevtools`
export type { QueryDevtoolsProps } from '@src/query';

// The identity is a required primitive key; the owner lease is the only writer.
const bridge = createAuthBridge<{ id: string }>({ getIdentity: (user) => user.id });

// @ts-expect-error `getIdentity` is required: a bridge without one cannot tell a re-read from another user
const withoutIdentity = createAuthBridge();

// @ts-expect-error `getIdentity` returns a `string | number` key, never the user object
const objectIdentity = createAuthBridge<{ id: string }>({ getIdentity: (user) => user });

// @ts-expect-error the bridge no longer publishes: the owner from `attach()` is the only writer
bridge.publishSession({ status: AuthStatus.Anonymous, user: null });

bridge.attach().publishSession({ status: AuthStatus.Anonymous, user: null });

void [withoutIdentity, objectIdentity];

// A refresh keeps its failure: `failure` is the last read's expected failure, `isDenied` the forbidden one.
declare const auth: AuthApi<{ id: string }>;
const failure: AppError | null = auth.failure;
const isDenied: boolean = auth.isDenied;

// @ts-expect-error `isDenied` is a read-only view of the session, never set by an app
auth.isDenied = true;

// @ts-expect-error `failure` is read-only too; `setUser` and `signOut` clear it
auth.failure = null;

declare const bff: BffAuthApi;
const bffFailure: AppError | null = bff.failure;
const bffIsDenied: boolean = bff.isDenied;

// A background re-read says what a signed-out answer does to a signed-in session.
declare const host: AuthStrategyHost<{ id: string }>;
void host.revalidate();
void host.revalidate({ onSignedOut: SignedOutAction.Settle });
void host.revalidate({ onSignedOut: SignedOutAction.Expire });

// @ts-expect-error a signed-out action is `expire` or `settle`
void host.revalidate({ onSignedOut: 'ignore' });

void [failure, isDenied, bffFailure, bffIsDenied];

// The router speaks `returnUrl` and `signInPath`; the `returnTo` names are gone.
const source: ReturnUrlSource = new URLSearchParams({ returnUrl: '/a#b' });
const signInLocation: string = buildSignInLocation('/sign-in', '/a?b=1#c');
const returnUrl: string = resolveReturnUrl(source, '/');
const returnUrlRef: ReturnType<typeof useReturnUrl> = useReturnUrl('/');
const guard = requireAuth(bridge, '/sign-in');
const redirect: () => void = signInRedirect({} as Parameters<typeof signInRedirect>[0], '/sign-in');

// @ts-expect-error `useReturnTo` is `useReturnUrl`
void router.useReturnTo;

// @ts-expect-error `buildReturnTo` is `buildSignInLocation`
void router.buildReturnTo;

// @ts-expect-error `resolveReturnTo` is `resolveReturnUrl`
void router.resolveReturnTo;

void [signInLocation, returnUrl, returnUrlRef, guard, redirect];

// One guard engine: `requireAuth` takes a gate the bridge fits, and every guard gets the navigation's signal.
// @ts-expect-error `requireAuth` takes a gate (`{ isAuthenticated(signal) }`), not a callback: pass the bridge
requireAuth(() => true);

const gate: AuthGate = { isAuthenticated: (signal: AbortSignal) => !signal.aborted };
const gated = requireAuth(gate);
const signal: GuardContext['signal'] = new AbortController().signal;

// Route persistence is off unless `{ storageKey }` is set; `false` and `restore` are gone.
// @ts-expect-error `routePersistence: false` is gone: off is the default
createAppRouter([], { routePersistence: false });

// @ts-expect-error `restore` is gone: a saved path is always restored, and the storage key is required
createAppRouter([], { routePersistence: { restore: true } });

const persisted = createAppRouter([], { routePersistence: { storageKey: 'app:route' } });
clearPersistedRoute('app:route');

void [gated, signal, persisted];
