import {
  computed,
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  toValue,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';

import { onClientReady } from '../dom';

export interface VisitInvitationRecord {
  invitations: number;
  lastInvitationAt?: string;
  completedAt?: string;
  hiddenPermanently: boolean;
}

export interface VisitInvitationPolicy {
  maxInvitations: number;
  retryDelayMs: number;
  completedRetryDelayMs: number;
}

export interface UseVisitInvitationOptions {
  record: MaybeRefOrGetter<VisitInvitationRecord>;
  policy: MaybeRefOrGetter<VisitInvitationPolicy>;
  onChange(record: VisitInvitationRecord): void;

  /**
   * The time, in epoch milliseconds, `isDue` is judged at; a ref or getter keeps it live. Default: a clock the hook
   * runs itself, refreshed every minute and when the page becomes visible, and released with the scope.
   */
  now?: MaybeRefOrGetter<number>;
}

/** How often the default clock refreshes; the finest delay a policy meaningfully counts in. */
const ClockIntervalMs = 60_000;

/**
 * A clock that follows the wall time: read at once, then every minute and whenever the page becomes visible (a
 * sleeping tab misses its timers). It starts on the client only and stops with the scope; on the server it holds
 * the time it was created at.
 */
function useWallClock(): Readonly<ShallowRef<number>> {
  const clock = shallowRef(Date.now());
  const refresh = (): void => {
    clock.value = Date.now();
  };
  let timer: ReturnType<typeof setInterval> | undefined;

  function stop(): void {
    if (timer === undefined) return;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', refresh);
    timer = undefined;
  }

  onClientReady(() => {
    stop();
    refresh();
    timer = setInterval(refresh, ClockIntervalMs);
    document.addEventListener('visibilitychange', refresh);
  });
  if (getCurrentScope()) onScopeDispose(stop);

  return clock;
}

export function isVisitInvitationDue(
  record: VisitInvitationRecord,
  policy: VisitInvitationPolicy,
  now = Date.now(),
): boolean {
  if (record.hiddenPermanently || record.invitations >= policy.maxInvitations) return false;
  if (record.invitations === 0) return true;
  const previous = record.lastInvitationAt ? Date.parse(record.lastInvitationAt) : Number.NaN;
  if (!Number.isFinite(previous)) return false;
  return now - previous >= (record.completedAt ? policy.completedRetryDelayMs : policy.retryDelayMs);
}

/** Applies a bounded invitation policy to reactive caller-owned visit state. */
export function useVisitInvitation(options: UseVisitInvitationOptions) {
  // A caller's `now` replaces the clock, so none runs for it.
  const clock = options.now === undefined ? useWallClock() : undefined;
  const due = computed(() =>
    isVisitInvitationDue(toValue(options.record), toValue(options.policy), toValue(options.now) ?? clock?.value),
  );

  const recordInvitation = (now = new Date()): VisitInvitationRecord => {
    const record = toValue(options.record);
    const policy = toValue(options.policy);
    const invitations = Math.min(policy.maxInvitations, record.invitations + 1);
    const next = {
      ...record,
      invitations,
      lastInvitationAt: now.toISOString(),
      hiddenPermanently: invitations >= policy.maxInvitations,
    };
    options.onChange(next);
    return next;
  };

  const markCompleted = (now = new Date()): VisitInvitationRecord => {
    const next = { ...toValue(options.record), completedAt: now.toISOString() };
    options.onChange(next);
    return next;
  };

  return {
    get isDue() {
      return due.value;
    },
    recordInvitation,
    markCompleted,
  };
}
