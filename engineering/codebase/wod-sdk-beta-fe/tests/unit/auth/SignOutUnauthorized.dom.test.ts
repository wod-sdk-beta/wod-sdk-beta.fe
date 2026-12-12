import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import {
  AuthProvider,
  AuthStatus,
  createBearerStrategy,
  createCookieStrategy,
  useAuth,
  type AuthApi,
  type AuthStrategy,
} from '@src/auth';
import { createApiClient } from '@src/foundation/http';
import { AppErrorFactory, ResultExtensions as R, type AppError, type Result } from '@src/foundation/results';

/*
 * One sign-out rule, in `AuthProvider`: a sign-out answered `unauthorized` means the server session was already gone,
 * so it resolves ok for every strategy; any other failure is returned. The state flips to anonymous either way.
 */

const unmounts: Array<() => void> = [];
afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
});

type SignOutAnswer = () => Promise<Result<void, AppError>>;

/** A strategy per transport shape, each told how its sign-out answers. */
const strategies: ReadonlyArray<readonly [string, (status: number, answer: SignOutAnswer) => AuthStrategy<string>]> = [
  [
    'cookie',
    (status) =>
      createCookieStrategy<string>({
        client: createApiClient({ fetch: async () => new Response(null, { status }) }),
        decodeUser: () => R.ok('alice'),
      }),
  ],
  [
    'bearer',
    (_status, answer) =>
      createBearerStrategy<string, string>({
        authenticate: async (user) => R.ok({ user, token: user }),
        signOut: answer,
      }),
  ],
  ['bespoke', (_status, answer) => ({ resolveUser: async () => R.ok('alice'), signOut: answer })],
];

function signedInApp(strategy: AuthStrategy<string>) {
  let auth!: AuthApi<string>;
  const Child = defineComponent({
    setup() {
      auth = useAuth<string>();
      return () => h('p', auth.user ?? '');
    },
  });
  const wrapper = mount(AuthProvider<string>, {
    props: { strategy, canResolveOnMount: false },
    slots: { default: () => h(Child) },
  });
  unmounts.push(() => wrapper.unmount());
  auth.setUser('alice');
  return auth;
}

describe('sign-out', () => {
  it.each(strategies)('a sign-out answered unauthorized counts as done, for the %s strategy', async (_name, create) => {
    const auth = signedInApp(create(401, async () => R.fail(AppErrorFactory.unauthorized())));
    expect(auth.status).toBe(AuthStatus.Authenticated);

    const outcome = await auth.signOut();

    expect(outcome).toEqual(R.ok(undefined));
    expect(auth.status).toBe(AuthStatus.Anonymous);
    expect(auth.user).toBeNull();
  });

  it.each(strategies)('another sign-out failure is returned, for the %s strategy', async (_name, create) => {
    const auth = signedInApp(create(500, async () => R.fail(AppErrorFactory.unavailable())));

    const outcome = await auth.signOut();

    expect(outcome.ok).toBe(false);
    expect(outcome).toMatchObject({ failure: { type: 'unavailable' } });
    expect(auth.status).toBe(AuthStatus.Anonymous);
  });

  it.each(strategies)('a successful sign-out stays ok, for the %s strategy', async (_name, create) => {
    const auth = signedInApp(create(204, async () => R.ok(undefined)));

    expect(await auth.signOut()).toEqual(R.ok(undefined));
    expect(auth.status).toBe(AuthStatus.Anonymous);
  });
});
