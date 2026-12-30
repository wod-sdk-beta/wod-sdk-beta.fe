import { defineComponent, h } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, AuthStatus, createAuthBridge, useAuth, type AuthApi, type AuthStrategy } from '@src/auth';
import { AppErrorFactory, ResultExtensions as R, type AppError, type Result } from '@src/foundation/results';

/*
 * `AuthApi.refresh`, `failure` and `isDenied` against a fake strategy whose `resolveUser` hands out one deferred read
 * per call: a settled session stays on screen while the read runs, and a read's outcome decides the session.
 */

type Read = Result<string | null, AppError>;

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

function setup(options: { canResolveOnMount?: boolean } = {}) {
  const reads: Array<ReturnType<typeof deferred<Read>>> = [];
  const strategy: AuthStrategy<string, string> = {
    resolveUser: () => {
      const read = deferred<Read>();
      reads.push(read);
      return read.promise;
    },
  };
  const bridge = createAuthBridge<string>({ getIdentity: (user) => user });
  const expired = vi.fn();
  bridge.subscribeExpired(expired);
  const invalidated = vi.fn();
  bridge.scope.subscribe(invalidated);
  const statuses: Array<AuthStatus> = [];
  const resolveErrors: Array<unknown> = [];
  let auth!: AuthApi<string, string>;
  const Child = defineComponent({
    setup() {
      auth = useAuth<string, string>();
      return () => h('p', auth.user ?? '');
    },
  });
  const wrapper = mount(AuthProvider<string, string>, {
    props: {
      strategy,
      bridge,
      canResolveOnMount: options.canResolveOnMount ?? true,
      onSessionChange: (session) => statuses.push(session.status),
      onResolveError: (error) => resolveErrors.push(error),
    },
    slots: { default: () => h(Child) },
  });
  unmounts.push(() => wrapper.unmount());
  /** Answers the nth read and lets the provider apply it. */
  const answer = async (index: number, read: Read): Promise<void> => {
    await flushPromises();
    reads[index]!.resolve(read);
    await flushPromises();
  };
  return { auth, reads, answer, expired, invalidated, statuses, resolveErrors };
}

/** A tab that has resolved `alice` already; the spies start clean. */
async function signedIn() {
  const app = setup();
  await app.answer(0, R.ok('alice'));
  app.expired.mockClear();
  app.invalidated.mockClear();
  return app;
}

describe('refresh', () => {
  it('refresh keeps a signed-in session on screen', async () => {
    const app = await signedIn();
    const before = app.statuses.length;

    const pending = app.auth.refresh();
    await flushPromises();

    expect(app.reads).toHaveLength(2);
    expect(app.auth.status).toBe(AuthStatus.Authenticated);
    expect(app.auth.user).toBe('alice');
    await app.answer(1, R.ok('alice'));
    expect(await pending).toEqual(R.ok('alice'));
    expect(app.statuses.slice(before)).not.toContain(AuthStatus.Resolving);
    expect(app.auth.status).toBe(AuthStatus.Authenticated);
  });

  it('refresh keeps a signed-out session on screen, and a found user signs it in', async () => {
    const app = setup();
    await app.answer(0, R.ok(null));
    const before = app.statuses.length;

    const pending = app.auth.refresh();
    await flushPromises();
    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    await app.answer(1, R.ok('alice'));
    await pending;

    expect(app.statuses.slice(before)).toEqual([AuthStatus.Authenticated]);
    expect(app.auth.user).toBe('alice');
  });

  it('refresh from unknown goes through resolving', async () => {
    const app = setup({ canResolveOnMount: false });
    expect(app.auth.status).toBe(AuthStatus.Unknown);

    const pending = app.auth.refresh();
    await flushPromises();
    expect(app.auth.status).toBe(AuthStatus.Resolving);
    expect(app.auth.isPending).toBe(true);
    await app.answer(0, R.ok('alice'));
    await pending;

    expect(app.statuses).toEqual([AuthStatus.Unknown, AuthStatus.Resolving, AuthStatus.Authenticated]);
  });

  it('a refresh that finds no user expires a signed-in session once', async () => {
    const app = await signedIn();

    const pending = app.auth.refresh();
    await app.answer(1, R.ok(null));
    await pending;

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.expired).toHaveBeenCalledOnce();
    expect(app.invalidated).toHaveBeenCalledOnce();
    expect(app.auth.failure).toBeNull();
  });

  it('a refresh that finds no user in a signed-out session changes nothing', async () => {
    const app = setup();
    await app.answer(0, R.ok(null));

    const pending = app.auth.refresh();
    await app.answer(1, R.ok(null));
    await pending;

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.expired).not.toHaveBeenCalled();
  });
});

describe('failure and denied', () => {
  it('a forbidden first read settles anonymous as denied', async () => {
    const app = setup();

    await app.answer(0, R.fail(AppErrorFactory.forbidden()));

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.auth.isDenied).toBe(true);
    expect(app.auth.failure?.type).toBe('forbidden');
    expect(app.resolveErrors).toHaveLength(1);
  });

  it('a forbidden refresh ends a signed-in session with no expiry', async () => {
    const app = await signedIn();

    const pending = app.auth.refresh();
    await app.answer(1, R.fail(AppErrorFactory.forbidden()));
    await pending;

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.auth.user).toBeNull();
    expect(app.auth.isDenied).toBe(true);
    expect(app.expired).not.toHaveBeenCalled();
    expect(app.invalidated).toHaveBeenCalledOnce();
    expect(app.resolveErrors).toHaveLength(1);
  });

  it('another failed first read settles anonymous and keeps the failure', async () => {
    const app = setup();

    await app.answer(0, R.fail(AppErrorFactory.unavailable()));

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.auth.failure?.type).toBe('unavailable');
    expect(app.auth.isDenied).toBe(false);
    expect(app.resolveErrors).toHaveLength(1);
  });

  it('a failed refresh keeps the session and sets the failure; the next success clears it', async () => {
    const app = await signedIn();

    const failed = app.auth.refresh();
    await app.answer(1, R.fail(AppErrorFactory.unavailable()));
    await failed;

    expect(app.auth.status).toBe(AuthStatus.Authenticated);
    expect(app.auth.user).toBe('alice');
    expect(app.auth.failure?.type).toBe('unavailable');
    expect(app.auth.isDenied).toBe(false);
    expect(app.resolveErrors).toHaveLength(1);
    expect(app.expired).not.toHaveBeenCalled();

    const next = app.auth.refresh();
    await app.answer(2, R.ok('alice'));
    await next;

    expect(app.auth.failure).toBeNull();
    expect(app.auth.status).toBe(AuthStatus.Authenticated);
  });

  it('a successful read clears a denied session', async () => {
    const app = setup();
    await app.answer(0, R.fail(AppErrorFactory.forbidden()));

    const pending = app.auth.refresh();
    await app.answer(1, R.ok('alice'));
    await pending;

    expect(app.auth.isDenied).toBe(false);
    expect(app.auth.failure).toBeNull();
    expect(app.auth.status).toBe(AuthStatus.Authenticated);
  });

  it('sign-out and setUser clear the failure', async () => {
    const app = setup();
    await app.answer(0, R.fail(AppErrorFactory.unavailable()));
    expect(app.auth.failure?.type).toBe('unavailable');

    app.auth.setUser('bob');
    expect(app.auth.failure).toBeNull();
    expect(app.auth.status).toBe(AuthStatus.Authenticated);

    const failed = app.auth.refresh();
    await app.answer(1, R.fail(AppErrorFactory.forbidden()));
    await failed;
    expect(app.auth.isDenied).toBe(true);

    await app.auth.signOut();
    expect(app.auth.failure).toBeNull();
    expect(app.auth.isDenied).toBe(false);
    expect(app.auth.status).toBe(AuthStatus.Anonymous);
  });

  it('a cancelled first read settles anonymous with no failure and no report', async () => {
    const app = setup();

    await app.answer(0, R.fail(AppErrorFactory.cancelled()));

    expect(app.auth.status).toBe(AuthStatus.Anonymous);
    expect(app.auth.failure).toBeNull();
    expect(app.resolveErrors).toHaveLength(0);
  });
});
