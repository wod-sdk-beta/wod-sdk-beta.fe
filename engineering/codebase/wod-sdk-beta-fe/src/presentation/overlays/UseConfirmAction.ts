import {
  callWithAsyncErrorHandling,
  ErrorCodes,
  getCurrentInstance,
  onScopeDispose,
  readonly,
  shallowRef,
  type Ref,
} from 'vue';
import { isThenable } from '../../foundation/async';
import { IsDevelopment } from '../../foundation/config';
import type { Result } from '../../foundation/results';

/** Defines a confirmed action and what follows it. */
export interface ConfirmActionOptions {
  /** Whether the surface that asks is open; the action does not run while it plays its exit. */
  readonly isOpen: () => boolean;

  /** Runs the action; a returned promise is awaited. */
  readonly run: () => unknown;

  /** Called once the action succeeds. */
  readonly onDone: () => void;

  /** Called with the error of a throw or a rejection, or with the failure of a failed `Result`. */
  readonly onError: (error: unknown) => void;

  /** Whether the owner hears `onError`; if not, a throw goes to Vue's error handling and a failed `Result` warns. */
  readonly isErrorListened: () => boolean;
}

/** Defines the state and the trigger of a confirmed action. */
export interface ConfirmAction {
  /** Whether the action is awaiting its promise. */
  readonly isPending: Readonly<Ref<boolean>>;

  /** Runs the action unless it is already running or the surface is closed. */
  readonly confirm: () => Promise<void>;
}

/** @internal Checks for a failed `Result`, which an SDK mutation settles to instead of rejecting. */
function isFailedResult(value: unknown): value is Extract<Result<never, unknown>, { readonly ok: false }> {
  return typeof value === 'object' && value !== null && (value as { ok?: unknown }).ok === false && 'failure' in value;
}

/** Runs a confirmed action once at a time and reports its outcome; after unmount only an unheard error is. */
export function useConfirmAction({
  isOpen,
  run,
  onDone,
  onError,
  isErrorListened,
}: ConfirmActionOptions): ConfirmAction {
  const instance = getCurrentInstance();
  const isPending = shallowRef(false);
  let isDisposed = false;

  onScopeDispose(() => {
    isDisposed = true;
  });

  /** Warns of a failure that would otherwise pass in silence. */
  function warnUnheard(failure: unknown): void {
    const name = instance?.type.name ?? 'useConfirmAction';
    console.warn(`[${name}] the confirm returned a failed \`Result\` and nothing listens to \`@error\`.`, failure);
  }

  /** Hands an error to `onErrorCaptured` and the app's error handler, as a failed event handler's goes. */
  function raise(error: unknown): void {
    callWithAsyncErrorHandling(() => Promise.reject(error), instance, ErrorCodes.COMPONENT_EVENT_HANDLER);
  }

  async function confirm(): Promise<void> {
    if (isPending.value || !isOpen()) return;
    let report = onDone;
    let thrown: { readonly error: unknown } | undefined;
    try {
      let outcome = run();
      if (isThenable(outcome)) {
        isPending.value = true;
        outcome = await outcome;
      }
      if (isFailedResult(outcome)) {
        const { failure } = outcome;
        report = () => onError(failure);
        if (IsDevelopment && !isErrorListened()) warnUnheard(failure);
      }
    } catch (error) {
      thrown = { error };
      report = () => onError(error);
    }
    isPending.value = false;
    if (!isDisposed) report();
    if (thrown && !isErrorListened()) raise(thrown.error);
  }

  return { isPending: readonly(isPending), confirm };
}
