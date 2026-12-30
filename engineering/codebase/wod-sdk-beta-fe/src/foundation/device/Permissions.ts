/** Defines the state of a queried permission. */
export const PermissionQueryState = {
  /** Refers to an allowed capability, which raises no prompt. */
  Granted: 'granted',

  /** Refers to a refusal only the browser settings can undo, so stop asking. */
  Denied: 'denied',

  /** Refers to an undecided permission; requesting the capability prompts. */
  Prompt: 'prompt',

  /** Refers to no usable answer: no Permissions API, an unknown name or an off-spec state. */
  Unsupported: 'unsupported',
} as const;

export type PermissionQueryState = (typeof PermissionQueryState)[keyof typeof PermissionQueryState];

/** Defines a permission name: the DOM names, or any string an engine knows ahead of the types. */
export type PermissionQueryName = PermissionName | (string & Record<never, never>);

/** Returns `navigator.permissions` where it is usable; `undefined` under SSR. */
function permissionsApi(): Permissions | undefined {
  try {
    if (typeof navigator === 'undefined') return undefined;
    const permissions: unknown = navigator.permissions;
    if (typeof permissions !== 'object' || permissions === null) return undefined;
    if (typeof (permissions as Permissions).query !== 'function') return undefined;
    return permissions as Permissions;
  } catch {
    return undefined;
  }
}

/** @internal Maps a status onto the union; an unreadable or off-spec state is `unsupported`. */
function readPermissionState(status: PermissionStatus): PermissionQueryState {
  try {
    const state: unknown = status.state;
    if (
      state === PermissionQueryState.Granted ||
      state === PermissionQueryState.Denied ||
      state === PermissionQueryState.Prompt
    ) {
      return state;
    }
  } catch {
    // A throwing `state` getter reads like an off-spec value.
  }
  return PermissionQueryState.Unsupported;
}

/** @internal Returns the live status object for `name`, or `null`; never rejects. */
async function getPermissionStatus(name: PermissionQueryName): Promise<PermissionStatus | null> {
  const permissions = permissionsApi();
  if (permissions === undefined) return null;

  try {
    // Safari throws synchronously for an unknown name, so the call sits inside the `try`.
    const status: unknown = await permissions.query({ name: name as PermissionName });
    if (typeof status !== 'object' || status === null) return null;
    return status as PermissionStatus;
  } catch {
    return null;
  }
}

/**
 * Reads a permission's state once; never rejects. `usePermissionState` follows changes.
 *
 * @param name The permission to query, such as `'geolocation'`.
 */
export async function queryPermission(name: PermissionQueryName): Promise<PermissionQueryState> {
  const status = await getPermissionStatus(name);
  return status === null ? PermissionQueryState.Unsupported : readPermissionState(status);
}

/**
 * @internal Calls `onChange` with the current state, then on each change; never throws.
 *
 * @param name The permission to follow.
 * @param onChange The listener; its throw is swallowed.
 * @returns The unsubscribe, safe to call before the status resolves.
 */
export function subscribeToPermissionChange(
  name: PermissionQueryName,
  onChange: (state: PermissionQueryState) => void,
): () => void {
  let cancelled = false;
  let detach: (() => void) | undefined;

  /** Hands the subscriber a state and swallows its throw. */
  const emit = (state: PermissionQueryState): void => {
    try {
      onChange(state);
    } catch {
      // The subscriber threw; the subscription stands.
    }
  };

  void getPermissionStatus(name).then(
    (status) => {
      if (cancelled) return;
      if (status === null) {
        emit(PermissionQueryState.Unsupported);
        return;
      }

      emit(readPermissionState(status));
      if (cancelled) return;

      const listener = (): void => {
        if (!cancelled) emit(readPermissionState(status));
      };
      try {
        status.addEventListener('change', listener);
        detach = () => {
          try {
            status.removeEventListener('change', listener);
          } catch {
            // A stand-in without `EventTarget`: nothing to detach.
          }
        };
      } catch {
        // No `addEventListener`: the one emitted state stands.
      }
    },
    // `getPermissionStatus` never rejects; the handler guards a future change.
    () => {
      if (!cancelled) emit(PermissionQueryState.Unsupported);
    },
  );

  return () => {
    cancelled = true;
    detach?.();
    detach = undefined;
  };
}
