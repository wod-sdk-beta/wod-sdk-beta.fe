import { describe, expect, it, vi } from 'vitest';
import { AuthStatus, createAuthBridge } from '@src/auth';

interface Profile {
  readonly id: string;
  readonly v: number;
}

const tick = (ms: number): Promise<'timeout'> => new Promise((done) => setTimeout(() => done('timeout'), ms));

describe('bridge identity', () => {
  it('a re-read user with the same identity keeps the scope', () => {
    const bridge = createAuthBridge<Profile>({ getIdentity: (user) => user.id });
    const owner = bridge.attach();
    const invalidated = vi.fn();
    bridge.scope.subscribe(invalidated);
    owner.publishSession({ status: AuthStatus.Authenticated, user: { id: 'a', v: 1 } });
    invalidated.mockClear();
    const snapshot = bridge.scope.capture();

    owner.publishSession({ status: AuthStatus.Authenticated, user: { id: 'a', v: 2 } });

    expect(snapshot.isCurrent()).toBe(true);
    expect(invalidated).not.toHaveBeenCalled();
    expect(bridge.getSession().user).toEqual({ id: 'a', v: 2 });
  });

  it('another identity invalidates the scope once', () => {
    const bridge = createAuthBridge<Profile>({ getIdentity: (user) => user.id });
    const owner = bridge.attach();
    owner.publishSession({ status: AuthStatus.Authenticated, user: { id: 'a', v: 1 } });
    const invalidated = vi.fn();
    bridge.scope.subscribe(invalidated);

    owner.publishSession({ status: AuthStatus.Authenticated, user: { id: 'b', v: 1 } });

    expect(invalidated).toHaveBeenCalledTimes(1);
  });

  it('a 401 during an unsettled read settles a bridge with no listener anonymous', async () => {
    const bridge = createAuthBridge<Profile>({ getIdentity: (user) => user.id });
    bridge.attach();
    const expired = vi.fn();
    bridge.subscribeExpired(expired);
    const wait = bridge.isAuthenticated();

    bridge.onUnauthorized(new Error('401'));

    expect(await Promise.race([wait, tick(20)])).toBe(false);
    expect(bridge.getSession().status).toBe(AuthStatus.Anonymous);
    expect(expired).not.toHaveBeenCalled();
  });

  it('a 401 during an unsettled read with a provider-style listener settles once', async () => {
    const bridge = createAuthBridge<Profile>({ getIdentity: (user) => user.id });
    const owner = bridge.attach();
    owner.subscribeUnauthorized(() => owner.publishSession({ status: AuthStatus.Anonymous, user: null }));
    const published = vi.fn();
    bridge.subscribeSession(published);
    const expired = vi.fn();
    bridge.subscribeExpired(expired);
    const wait = bridge.isAuthenticated();

    bridge.onUnauthorized(new Error('401'));

    expect(await wait).toBe(false);
    expect(published).toHaveBeenCalledTimes(1);
    expect(published).toHaveBeenCalledWith({ status: AuthStatus.Anonymous, user: null });
    expect(expired).not.toHaveBeenCalled();
  });
});
