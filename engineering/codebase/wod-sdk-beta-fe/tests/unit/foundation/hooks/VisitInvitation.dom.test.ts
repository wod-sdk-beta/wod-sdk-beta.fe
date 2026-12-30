import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { useVisitInvitation, type VisitInvitationPolicy, type VisitInvitationRecord } from '@src/foundation/hooks';

const Hour = 60 * 60 * 1000;
const Start = Date.parse('2026-09-25T12:00:00Z');
const policy: VisitInvitationPolicy = { maxInvitations: 3, retryDelayMs: Hour, completedRetryDelayMs: 24 * Hour };
const record: VisitInvitationRecord = {
  invitations: 1,
  lastInvitationAt: new Date(Start).toISOString(),
  hiddenPermanently: false,
};

beforeEach(() => {
  vi.useFakeTimers({ now: Start });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('visit invitation clock', () => {
  it('becomes due when time passes', async () => {
    const scope = effectScope();
    const invitation = scope.run(() => useVisitInvitation({ record, policy, onChange: () => {} }))!;
    expect(invitation.isDue).toBe(false);

    await vi.advanceTimersByTimeAsync(61 * 60 * 1000);
    expect(invitation.isDue).toBe(true);
    scope.stop();
  });

  it('an explicit now overrides the clock', async () => {
    const now = ref(Start);
    const scope = effectScope();
    const invitation = scope.run(() => useVisitInvitation({ record, policy, now, onChange: () => {} }))!;
    expect(vi.getTimerCount()).toBe(0);

    await vi.advanceTimersByTimeAsync(3 * Hour);
    expect(invitation.isDue).toBe(false);

    now.value = Start + Hour;
    expect(invitation.isDue).toBe(true);
    scope.stop();
  });

  it('refreshes the clock when the page becomes visible', () => {
    const scope = effectScope();
    const invitation = scope.run(() => useVisitInvitation({ record, policy, onChange: () => {} }))!;
    expect(invitation.isDue).toBe(false);

    vi.setSystemTime(Start + 2 * Hour);
    expect(invitation.isDue).toBe(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(invitation.isDue).toBe(true);
    scope.stop();
  });

  it('runs no timer while the page is hidden, and judges again when it shows', async () => {
    const scope = effectScope();
    const invitation = scope.run(() => useVisitInvitation({ record, policy, onChange: () => {} }))!;
    const state = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(2 * Hour);
    expect(invitation.isDue).toBe(false);

    state.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(invitation.isDue).toBe(true);
    scope.stop();
  });

  it('stops its clock with the scope', async () => {
    const scope = effectScope();
    scope.run(() => useVisitInvitation({ record, policy, onChange: () => {} }));
    expect(vi.getTimerCount()).toBe(1);
    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
  });
});
