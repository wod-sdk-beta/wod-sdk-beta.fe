import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthStatus, createAuthBridge, createBffStrategy, createRedirectStrategy } from '@src/auth';
import { ApiFailureFactory, createApiClient } from '@src/foundation/http';
import { ResultExtensions as R } from '@src/foundation/results';

/*
 * The default return URL under a real browser location: the bridge's expiry reader and a no-argument `signIn()`
 * read `pathname + search + hash`, so the page is remembered whole across the sign-in.
 */

const Location = '/x?y=1#z';

afterEach(() => history.replaceState(null, '', '/'));

describe('default return URL under a browser location', () => {
  it('the bridge expiry reader returns the current path, search and hash', () => {
    history.replaceState(null, '', Location);
    const bridge = createAuthBridge<{ id: string }>({ getIdentity: (user) => user.id });
    bridge.attach().publishSession({ status: AuthStatus.Authenticated, user: { id: 'a' } });
    const expired = vi.fn();
    bridge.subscribeExpired(expired);

    bridge.expire();

    expect(expired).toHaveBeenCalledWith({ returnUrl: Location, error: undefined });
  });

  it('the redirect strategy signIn() with no argument uses the location, hash kept', async () => {
    history.replaceState(null, '', Location);
    const navigate = vi.fn();
    const strategy = createRedirectStrategy({
      client: createApiClient(),
      decodeUser: () => R.fail(ApiFailureFactory.create('validation')),
      navigate,
    });

    expect(await strategy.signIn!(undefined, {})).toEqual(R.ok(undefined));

    const url = String(navigate.mock.calls[0]?.[0]);
    expect(new URL(url, 'http://app.test').searchParams.get('returnUrl')).toBe(Location);
  });

  it('the BFF strategy signIn() with no argument uses the location, hash kept', async () => {
    history.replaceState(null, '', Location);
    const navigate = vi.fn();
    const bff = createBffStrategy({ navigate, sync: false, refresh: false });

    expect(await bff.signIn!(undefined, {})).toEqual(R.ok(undefined));

    expect(navigate).toHaveBeenCalledWith('/api/identity/sign-in?returnUrl=%2Fx%3Fy%3D1%23z');
  });
});
