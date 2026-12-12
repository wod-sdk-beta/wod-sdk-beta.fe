import {
  AuthStatus,
  SignedOutAction,
  createAuthBridge,
  type AuthApi,
  type AuthStrategyHost,
  type BffAuthApi,
} from '@src/auth';
import type { AppError } from '@src/foundation/results';

/* Compiled by vue-tsc (`pnpm typecheck`): the F4 app-layer API. Each `@ts-expect-error` marks an API the SDK dropped;
   an unused directive means it came back. */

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
