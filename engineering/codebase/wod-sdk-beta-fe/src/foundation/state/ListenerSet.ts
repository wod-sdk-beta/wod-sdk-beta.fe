/** Configures a listener set. */
export interface ListenerSetOptions {
  /** Receives what a listener threw; omitted, the failure is reported as an uncaught error. */
  readonly onError?: (error: unknown) => void;
}

/** The subscribers of one event. */
export interface ListenerSet<TArgs extends ReadonlyArray<unknown>> {
  /** Subscribes `listener`, once however often it is added; returns its disposer. */
  readonly add: (listener: (...args: TArgs) => void) => () => void;
  /** Calls every listener subscribed when the emit starts; one that throws never stops the others. */
  readonly emit: (...args: TArgs) => void;
  /** Drops every listener. */
  readonly clear: () => void;
}

/** Reports a failure nobody handles the way the platform reports a throwing event listener. */
function reportUncaught(error: unknown): void {
  if (typeof globalThis.reportError === 'function') globalThis.reportError(error);
  else console.error('A listener threw', error);
}

/** Runs one subscriber callback: its failure goes to `onError`, never to the caller. */
export function runIsolated(run: () => void, onError?: (error: unknown) => void): void {
  try {
    run();
  } catch (error) {
    try {
      if (onError) onError(error);
      else reportUncaught(error);
    } catch (handlerFailure) {
      reportUncaught(handlerFailure);
    }
  }
}

/** Creates an isolated fan-out: the one way a store notifies its subscribers. */
export function createListenerSet<TArgs extends ReadonlyArray<unknown> = []>(
  options: ListenerSetOptions = {},
): ListenerSet<TArgs> {
  const listeners = new Set<(...args: TArgs) => void>();
  return {
    add: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit: (...args) => {
      for (const listener of [...listeners]) runIsolated(() => listener(...args), options.onError);
    },
    clear: () => listeners.clear(),
  };
}
