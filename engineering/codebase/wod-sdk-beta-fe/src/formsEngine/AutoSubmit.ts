import type { AppFormOptions } from './AppForm';
import { SubmitOn } from './enums/SubmitOn';

/** What an engine gives its auto-submit timer — every member is read at call time. */
export interface AutoSubmitOptions {
  readonly readMode: () => AppFormOptions<object>['submitOn'];
  /** The trailing debounce, ms; `0` when unset. */
  readonly readDelayMs: () => number | undefined;
  readonly submit: () => Promise<boolean>;
}

/** The `submitOn: 'change'` debounce of one form. */
export interface AutoSubmit {
  /** Restarts the debounce after a user write; does nothing unless the form submits on change. */
  readonly schedule: () => void;
  /** Drops the pending submit: reset, cancel and disposal. */
  readonly cancel: () => void;
}

/** Creates the trailing-debounced auto-submit, so a burst of writes lands as one submit. */
export function createAutoSubmit(options: AutoSubmitOptions): AutoSubmit {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cancel = (): void => {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
  };

  return {
    cancel,
    schedule: () => {
      if (options.readMode() !== SubmitOn.Change) return;
      cancel();
      timer = setTimeout(() => {
        timer = null;
        void options.submit();
      }, options.readDelayMs() ?? 0);
    },
  };
}
