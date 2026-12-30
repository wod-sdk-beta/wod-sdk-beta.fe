import { deepEqual } from '../foundation/collections';

import { untilFormAbort } from './FormOperations';
import { snapshotFormValues } from './FormSnapshot';

/** What an engine gives its submit queue — every member is read at call time. */
export interface SubmitQueueOptions<TValues extends object> {
  /** The live editing values. */
  readonly readValues: () => TValues;
  /** The saved values a trailing snapshot is compared against. */
  readonly readBaseline: () => TValues;
  /** Submits one detached snapshot and resolves its verdict. */
  readonly run: (values: TValues) => Promise<boolean>;
  /** The request signal of the current form session; a reset or cancel replaces it. */
  readonly signal: () => AbortSignal;
  readonly isDisposed: () => boolean;
}

/** The single-flight submit path of one form. */
export interface SubmitQueue {
  /** Starts a submit, or joins the one in flight and queues a trailing snapshot when the values moved on. */
  readonly submit: () => Promise<boolean>;
}

/** Creates the queue every engine submits through, so repeats coalesce and only the latest edit trails. */
export function createSubmitQueue<TValues extends object>(options: SubmitQueueOptions<TValues>): SubmitQueue {
  let inFlight: Promise<boolean> | null = null;
  let submitting: TValues | null = null;
  /* The session a newer trigger was queued in: a reset or cancel replaces the signal, which drops it. */
  let trailing: AbortSignal | null = null;

  const isTrailingDue = (): boolean =>
    !options.isDisposed() &&
    trailing === options.signal() &&
    !deepEqual(options.readValues(), submitting) &&
    !deepEqual(options.readValues(), options.readBaseline());

  async function drain(): Promise<boolean> {
    let successful = false;
    do {
      trailing = null;
      submitting = snapshotFormValues(options.readValues());
      successful = await untilFormAbort(options.run(submitting), options.signal(), false);
    } while (isTrailingDue());
    return successful;
  }

  return {
    submit: async () => {
      if (options.isDisposed()) return false;
      if (inFlight) {
        if (!deepEqual(options.readValues(), submitting)) trailing = options.signal();
        return inFlight;
      }
      inFlight = drain();
      try {
        return await inFlight;
      } finally {
        inFlight = null;
        submitting = null;
      }
    },
  };
}
