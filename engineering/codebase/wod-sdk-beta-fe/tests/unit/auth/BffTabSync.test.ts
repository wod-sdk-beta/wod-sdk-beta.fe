import { describe, expect, it, vi } from 'vitest';
import { SignedOutAction } from '@src/auth';
import { BffSyncKind, connectBffSession, type BffSessionLink } from '@src/auth/BffSessionSync';
import { Anonymous, fakeHost, Minute, signedIn, user } from '../../support/FakeAuthHost';

/*
 * The real `BroadcastChannel` between two links, with no fake clock: delivery rides the event loop, so this is the
 * one place the transport itself is exercised rather than the in-process hub.
 */

describe('tab sync over BroadcastChannel', () => {
  it('delivers a sign-in and a sign-out announcement to the other tab only', async () => {
    const name = `bff-test-${Math.random()}`;
    const options = { sync: { channelName: name }, refresh: false, now: Date.now } as const;
    const a = fakeHost(Anonymous);
    const b = fakeHost(Anonymous);
    const links: BffSessionLink[] = [connectBffSession(a, options), connectBffSession(b, options)];

    a.set(signedIn(user(30 * Minute)));
    await vi.waitFor(() => expect(b.revalidate).toHaveBeenCalledTimes(1));

    links[0]?.announce('signed-out');
    await vi.waitFor(() => expect(b.revalidate).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(a.revalidate).not.toHaveBeenCalled();
    expect(b.revalidate).toHaveBeenCalledTimes(2);
    // The kind crosses the real channel: a sign-in re-reads as an expiry, a sign-out settles, an expiry expires.
    expect(b.revalidate).toHaveBeenNthCalledWith(1, { onSignedOut: SignedOutAction.Expire });
    expect(b.revalidate).toHaveBeenNthCalledWith(2, { onSignedOut: SignedOutAction.Settle });

    links[0]?.announce(BffSyncKind.Expired);
    await vi.waitFor(() => expect(b.revalidate).toHaveBeenCalledTimes(3));
    expect(b.revalidate).toHaveBeenNthCalledWith(3, { onSignedOut: SignedOutAction.Expire });

    for (const link of links) link.dispose();
  });
});
