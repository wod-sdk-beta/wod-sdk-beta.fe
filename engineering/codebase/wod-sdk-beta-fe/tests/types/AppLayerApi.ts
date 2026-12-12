import { AuthStatus, createAuthBridge } from '@src/auth';

/* Compiled by vue-tsc (`pnpm typecheck`): the F4 app-layer API. Each `@ts-expect-error` marks an API the SDK dropped;
   an unused directive means it came back. */

// The identity is a required primitive key; the owner lease is the only writer.
const bridge = createAuthBridge<{ id: string }>({ getIdentity: (user) => user.id });

// @ts-expect-error `getIdentity` is required: a bridge without one cannot tell a re-read from another user
const withoutIdentity = createAuthBridge();

// @ts-expect-error `getIdentity` returns a `string | number` key, never the user object
const objectIdentity = createAuthBridge<{ id: string }>({ getIdentity: (user) => user });

// @ts-expect-error the bridge no longer publishes: the owner from `attach()` is the one writer
bridge.publishSession({ status: AuthStatus.Anonymous, user: null });

bridge.attach().publishSession({ status: AuthStatus.Anonymous, user: null });

void [withoutIdentity, objectIdentity];
