import { defineComponent, h, onMounted } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AuthProvider,
  AuthStatus,
  SignedOutAction,
  createAuthBridge,
  useAuth,
  type AuthApi,
  type AuthStrategy,
  type AuthStrategyHost,
} from '@src/auth';
import { AppErrorFactory, ResultExtensions as R, type AppError, type Result } from '@src/foundation/results';

/*
 * The provider's failure lifecycle and read arbitration, against a fake strategy whose reads, sign-ins and sign-outs
 * are each held until the test answers them: which events clear `failure`, how an explicit `refresh()` meets a
 * running sign-in or sign-out, and which signed-out action a shared read takes. `AuthRefresh.dom.test.ts` covers the
 * rest of the outcome table.
 */

type Read = Result<string | null, AppError>;
type Gate<T> = ReturnType<typeof deferred<T>>;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { resolve, promise };
}

const unmounts: Array<() => void> = [];
afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
});

/** A strategy that hands out one held answer per call, and keeps the host it was connected to. */
function fakeStrategy() {
  const reads: Array<Gate<Read>> = [];
  const signIns: Array<Gate<Read>> = [];
  const signOuts: Array<Gate<Result<void, AppError>>> = [];
  let host: AuthStrategyHost<string> | undefined;
  const hold = <T>(gates: Array<Gate<T>>): Promise<T> => {
    const gate = deferred<T>();
    gates.push(gate);
    return gate.promise;
  };
  const strategy: AuthStrategy<string, string> = {
    resolveUser: () => hold(reads),
    signIn: () => hold(signIns),
    signOut: () => hold(signOuts),
    connect: (connected) => {
      host = connected;
      return () => {};
    },
  };
  return {
    strategy,
    reads,
    signIns,
    signOuts,
    host: (): AuthStrategyHost<string> => host!,
  };
}

function setup(onChildMounted?: (auth: AuthApi<string, string>) => void) {
  const fake = fakeStrategy();
  const bridge = createAuthBridge<string>({ getIdentity: (user) => user });
  const expired = vi.fn();
  bridge.subscribeExpired(expired);
  const invalidated = vi.fn();
  bridge.scope.subscribe(invalidated);
  const resolveErrors: Array<unknown> = [];
  const statuses: Array<AuthStatus> = [];
  const handled: Array<unknown> = [];
  let auth!: AuthApi<string, string>;
  const Child = defineComponent({
    setup() {
      auth = useAuth<string, string>();
      if (onChildMounted) onMounted(() => onChildMounted(auth));
      return () => h('p', auth.user ?? '');
    },
  });
  const wrapper = mount(AuthProvider<string, string>, {
    props: {
      strategy: fake.strategy,
      bridge,
      onResolveError: (error) => resolveErrors.push(error),
      onSessionChange: (session) => statuses.push(session.status),
    },
    slots: { default: () => h(Child) },
    global: { config: { errorHandler: (error) => handled.push(error) } },
  });
  unmounts.push(() => wrapper.unmount());
  /** Answers the nth read and lets the provider apply it. */
  const answerRead = async (index: number, read: Read): Promise<void> => {
    await flushPromises();
    fake.reads[index]!.resolve(read);
    await flushPromises();
  };
  const swap = async (next: AuthStrategy<string, string>): Promise<void> => {
    await wrapper.setProps({ strategy: next });
    await flushPromises();
  };
  return { ...fake, auth, bridge, answerRead, swap, expired, invalidated, resolveErrors, statuses, handled };
}

/** A tab that has resolved `alice` already; the spies start clean. */
async function signedInApp() {
  const app = setup();
  await app.answerRead(0, R.ok('alice'));
  app.expired.mockClear();
  app.invalidated.mockClear();
  return app;
}

/** A tab whose first read failed: anonymous, with `failure` set. */
async function failedApp(failure: AppError) {
  const app = setup();
  await app.answerRead(0, R.fail(failure));
  expect(app.auth.status).toBe(AuthStatus.Anonymous);
  expect(app.auth.failure?.type).toBe(failure.type);
  return app;
}

describe('failure is cleared by', () => {
  it('a sign-in that returns a user', async () => {
    const app = await failedApp(AppErrorFactory.forbidden());
    expect(app.auth.isDenied).toBe(true);

    const pending = app.auth.signIn('bob');
    await flushPromises();
    app.signIns[0]!.resolve(R.ok('bob'));
    expect(await pending).toEqual(R.ok('bob'));

    expect(app.auth.status).toBe(AuthStatus.Authenticated);
    expect(app.auth.user).toBe('bob');
    expect(app.auth.failure).toBeNull();
    expect(app.auth.isDenied).toBe(false);
  });

  it('a strategy swap, before the new strategy has read', async () => {
    const app = await failedApp(AppErrorFactory.forbidden());
    expect(app.auth.isDenied).toBe(true);
    const next = fakeStrategy();

    await app.swap(next.strategy);

    expect(next.reads).toHaveLength(1);
    expect(app.auth.status).toBe(AuthStatus.Resolving);
    expect(app.auth.failure).toBeNull();
    expect(app.auth.isDenied).toBe(false);
  });

  it.each([
    ['an anonymous', async () => failedApp(AppErrorFactory.forbidden()), 0],
    [
      'a signed-in',
      async () => {
        const app = await signedInApp();
        const failed = app.auth.refresh();
        await app.answerRead(1, R.fail(AppErrorFactory.unavailable()));
        await failed;
        expect(app.auth.status).toBe(AuthStatus.Authenticated);
        expect(app.auth.failure?.type).toBe('unavailable');
        return app;
      },
      1,
    ],
  ])('a read that finds no user, from %s session that holds a failure', async (_name, prepare, expiries) => {
    const app = await prepare();
    const readsBefore = app.reads.length;

    const pending = app.auth.refresh();
    await app.answerRead(readsBefore, R.ok(null));
    expect(await pending).toEqual(R.ok(null));

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.auth.failure).toBeNull();
    expect(app.auth.isDenied).toBe(false);
    expect(app.expired).toHaveBeenCalledTimes(expiries);
  });
});

describe('an expiry', () => {
  it('clears the failure an earlier read left behind', async () => {
    const app = await signedInApp();
    const failed = app.auth.refresh();
    await app.answerRead(1, R.fail(AppErrorFactory.unavailable()));
    await failed;
    expect(app.auth.failure?.type).toBe('unavailable');

    app.bridge.onUnauthorized();

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.expired).toHaveBeenCalledOnce();
    expect(app.auth.failure).toBeNull();
  });
});

describe('an action a child starts in its own mount hook', () => {
  it('is not cancelled by the mount read, which is no longer needed once it signs in', async () => {
    let signedIn!: Promise<Read>;
    const app = setup((auth) => (signedIn = auth.signIn('bob')));
    await flushPromises();
    expect(app.signIns).toHaveLength(1);

    app.signIns[0]!.resolve(R.ok('bob'));
    expect(await signedIn).toEqual(R.ok('bob'));
    await flushPromises();

    expect(app.auth.user).toBe('bob');
    expect(app.reads).toHaveLength(0);
  });

  it('is followed by the mount read when it settled nothing', async () => {
    let signedIn!: Promise<Read>;
    const app = setup((auth) => (signedIn = auth.signIn('bob')));
    await flushPromises();

    app.signIns[0]!.resolve(R.fail(AppErrorFactory.unavailable()));
    expect(await signedIn).toMatchObject({ ok: false, failure: { type: 'unavailable' } });
    await app.answerRead(0, R.ok('alice'));

    expect(app.auth.user).toBe('alice');
  });

  it('reaches the server when it is a sign-out', async () => {
    let signedOut!: Promise<Result<void, AppError>>;
    const app = setup((auth) => (signedOut = auth.signOut()));
    await flushPromises();
    expect(app.signOuts).toHaveLength(1);

    app.signOuts[0]!.resolve(R.ok(undefined));
    expect(await signedOut).toEqual(R.ok(undefined));
    await flushPromises();

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.reads).toHaveLength(0);
  });
});

describe('a bridge listener', () => {
  it('that throws keeps the session from no other observer', async () => {
    const app = await signedInApp();
    const heard: Array<AuthStatus> = [];
    app.host().subscribe((session) => heard.push(session.status));
    app.statuses.length = 0;
    app.bridge.subscribeSession(() => {
      throw new Error('listener bug');
    });

    app.auth.setUser(null);

    expect(app.handled).toHaveLength(1);
    expect(app.statuses).toEqual([AuthStatus.Anonymous]);
    expect(heard).toEqual([AuthStatus.Anonymous]);
  });

  it('that changes the session again leaves the newest one last for every observer', async () => {
    const app = setup();
    const later: Array<AuthStatus> = [];
    const heard: Array<AuthStatus> = [];
    app.bridge.subscribeSession((session) => {
      if (session.user === 'alice') app.auth.setUser(null);
    });
    app.bridge.subscribeSession((session) => later.push(session.status));
    app.host().subscribe((session) => heard.push(session.status));

    await app.answerRead(0, R.ok('alice'));

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.bridge.getSession().status).toBe(AuthStatus.Anonymous);
    expect(later.at(-1)).toBe(AuthStatus.Anonymous);
    expect(app.statuses.at(-1)).toBe(AuthStatus.Anonymous);
    expect(heard.at(-1)).toBe(AuthStatus.Anonymous);
  });
});

describe('refresh against a running action', () => {
  const actions = [
    [
      'sign-in',
      async () => {
        const app = setup();
        await app.answerRead(0, R.ok(null));
        return { app, start: () => app.auth.signIn('bob') };
      },
    ],
    [
      'sign-out',
      async () => {
        const app = await signedInApp();
        return { app, start: () => app.auth.signOut() };
      },
    ],
  ] as const;

  it.each(actions)(
    'refresh supersedes a running %s where a background revalidation yields to it',
    async (_name, prepare) => {
      const { app, start } = await prepare();
      const action = start();
      await flushPromises();
      expect(app.reads).toHaveLength(1);

      // A background read leaves the action alone and reads nothing.
      expect(await app.host().revalidate()).toMatchObject({ ok: false, failure: { type: 'cancelled' } });
      expect(app.reads).toHaveLength(1);

      // An explicit refresh reads, and the action it superseded settles cancelled.
      const refresh = app.auth.refresh();
      await flushPromises();
      expect(app.reads).toHaveLength(2);
      await app.answerRead(1, R.ok(null));

      expect(await refresh).toEqual(R.ok(null));
      expect(await action).toMatchObject({ ok: false, failure: { type: 'cancelled' } });
      expect(app.auth.status).toBe(AuthStatus.Anonymous);
      expect(app.expired).not.toHaveBeenCalled();
    },
  );
});

describe('a shared read', () => {
  const settle = (app: Awaited<ReturnType<typeof signedInApp>>) =>
    app.host().revalidate({ onSignedOut: SignedOutAction.Settle });
  const expire = (app: Awaited<ReturnType<typeof signedInApp>>) => app.auth.refresh();

  it.each([
    ['a refresh joining a peer sign-out read', settle, expire],
    ['a peer sign-out joining a refresh', expire, settle],
  ])('takes Settle whichever joins first: %s', async (_name, first, joining) => {
    const app = await signedInApp();

    const started = first(app);
    await flushPromises();
    const joined = joining(app);
    await flushPromises();
    expect(app.reads).toHaveLength(2);
    await app.answerRead(1, R.ok(null));

    expect(await started).toEqual(R.ok(null));
    expect(await joined).toEqual(R.ok(null));
    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.expired).not.toHaveBeenCalled();
    expect(app.invalidated).toHaveBeenCalledOnce();
  });
});
