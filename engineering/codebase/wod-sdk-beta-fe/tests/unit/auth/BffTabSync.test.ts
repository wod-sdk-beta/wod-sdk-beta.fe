import { describe, expect, it, vi } from 'vitest';
import { SignedOutAction } from '@src/auth';
import { BffSyncKind, connectBffSession, type BffSessionLink } from '@src/auth/BffSessionSync';
import { Anonymous, fakeHost, Minute, signedIn, user, type FakeHost } from '../../support/FakeAuthHost';

/*
 * The real `BroadcastChannel` between two links, with no fake clock: delivery rides the event loop, so this is the
 * one place the transport itself is exercised rather than the in-process hub.
 */

describe('tab sync over BroadcastChannel', () => {
  it('delivers a sign-in and a sign-out announcement to the other tab only', async () => {
    const name = `bff-test-${Math.random()}`;
    const connect = (host: FakeHost): BffSessionLink =>
      connectBffSession(host, {
        sync: { channelName: name },
        refresh: false,
        now: Date.now,
        getGeneration: () => host.revalidate.mock.calls.length,
      });
    const a = fakeHost(Anonymous);
    const b = fakeHost(Anonymous);
    const links: Array<BffSessionLink> = [connect(a), connect(b)];

    a.set(signedIn(user(30 * Minute)));
    await vi.waitFor(() => expect(b.revalidate).toHaveBeenCalledTimes(1));

    links[0]?.announce('signed-out');
    await vi.waitFor(() => expect(b.revalidate).toHaveBeenCalledTimes(2));
    // The kind crosses the real channel: a sign-in re-reads as an expiry, a sign-out settles, an expiry expires.
    expect(b.revalidate).toHaveBeenNthCalledWith(1, { onSignedOut: SignedOutAction.Expire });
    expect(b.revalidate).toHaveBeenNthCalledWith(2, { onSignedOut: SignedOutAction.Settle });

    links[0]?.announce(BffSyncKind.Expired);
    await vi.waitFor(() => expect(b.revalidate).toHaveBeenCalledTimes(3));
    expect(b.revalidate).toHaveBeenNthCalledWith(3, { onSignedOut: SignedOutAction.Expire });

    // One sender's messages arrive in order, so an echo of the three hints above would have reached `a` before this.
    links[1]?.announce(BffSyncKind.Expired);
    await vi.waitFor(() => expect(a.revalidate).toHaveBeenCalled());
    expect(a.revalidate).toHaveBeenCalledOnce();
    expect(b.revalidate).toHaveBeenCalledTimes(3);

    for (const link of links) link.dispose();
  });
});
