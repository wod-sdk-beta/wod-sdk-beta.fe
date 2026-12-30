import { inject, type InjectionKey } from 'vue';

/** Defines the open state a card shares with its content. */
export interface OnboardingContextValue {
  /** Whether the list is open; a live getter. */
  readonly open: boolean;

  /** Sets whether the list is open. */
  readonly setOpen: (open: boolean) => void;
}

/** @internal The record a task registers with its card. */
export interface OnboardingTaskRecord {
  /** Whether the task is done; a live getter. */
  readonly isDone: boolean;
}

/** @internal The registry a card counts its tasks in. */
export interface OnboardingRegistry {
  readonly register: (task: OnboardingTaskRecord) => void;
  readonly unregister: (task: OnboardingTaskRecord) => void;
}

export const OnboardingContextKey: InjectionKey<OnboardingContextValue> = Symbol('wod.onboardingChecklist');

/** @internal Identifies the task registry of the surrounding card. */
export const OnboardingRegistryKey: InjectionKey<OnboardingRegistry> = Symbol('wod.onboardingChecklist.registry');

/** Reads the surrounding card and throws outside one. */
export function useOnboardingChecklist(): OnboardingContextValue {
  const context = inject(OnboardingContextKey, null);
  if (!context) throw new Error('useOnboardingChecklist must be used inside <OnboardingChecklistCard>');
  return context;
}
