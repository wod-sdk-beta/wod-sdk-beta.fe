import { computed, toValue, type MaybeRefOrGetter } from 'vue';

import { useMinuteClock } from '../datetime/hooks/UseMinuteClock';

/** Defines what the app keeps about one visitor's invitations. */
export interface VisitInvitationRecord {
  readonly invitations: number;
  readonly lastInvitationAt?: string;
  readonly completedAt?: string;
  readonly hiddenPermanently: boolean;
}

/** Defines how often a visitor may be invited. */
export interface VisitInvitationPolicy {
  readonly maxInvitations: number;
  readonly retryDelayMs: number;
  readonly completedRetryDelayMs: number;
}

/** Defines the options of `useVisitInvitation`. */
export interface UseVisitInvitationOptions {
  readonly record: MaybeRefOrGetter<VisitInvitationRecord>;
  readonly policy: MaybeRefOrGetter<VisitInvitationPolicy>;
  onChange(record: VisitInvitationRecord): void;

  /** The time `isDue` is judged at; by default the page's minute clock. */
  readonly now?: MaybeRefOrGetter<number>;
}

/** Reports whether the policy allows another invitation at `now`. */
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
  const clock = options.now === undefined ? useMinuteClock() : undefined;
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
