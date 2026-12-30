import type { AppError, Result } from '../foundation/results';
/** Defines the lifecycle phase of the app session state machine. */
export const AuthStatus = {
  /** Refers to a session not yet examined — provider mounted with `canResolveOnMount: false`, no action run yet. */
  Unknown: 'unknown',
  /** Refers to an in-flight me-resolve — render a splash/spinner, not the login gate. */
  Resolving: 'resolving',
  /** Refers to a settled, signed-in session carrying a user. */
  Authenticated: 'authenticated',
  /** Refers to a settled, signed-out session. */
  Anonymous: 'anonymous',
} as const;

export type AuthStatus = (typeof AuthStatus)[keyof typeof AuthStatus];

/** Defines a snapshot of the session — `user` is non-null exactly when `status` is `authenticated`. */
export interface AuthSession<TUser = unknown> {
  /** The current machine phase (`unknown → resolving → authenticated | anonymous`). */
  readonly status: AuthStatus;

  /** The signed-in user, or `null` outside `authenticated`. */
  readonly user: TUser | null;
}

/** Defines the call context passed to strategy delegates — forward `signal` to the transport when present. */
export interface AuthResolveContext {
  /** An optional cancellation signal for the underlying request. */
  readonly signal?: AbortSignal;
}

/** Defines what a background re-read does when it finds a signed-in session gone. */
export const SignedOutAction = {
  /** Refers to one expiry through the bridge: anonymous, scope invalidated, expiry listeners run. */
  Expire: 'expire',
  /** Refers to a quiet flip to anonymous with no expiry -- the session ended by a sign-out another tab already made. */
  Settle: 'settle',
} as const;

export type SignedOutAction = (typeof SignedOutAction)[keyof typeof SignedOutAction];

/** Defines the options of {@link AuthStrategyHost.revalidate}. */
export interface AuthRevalidateOptions {
  /** What a signed-out answer does to a signed-in session. Default `Expire`. */
  readonly onSignedOut?: SignedOutAction;
}

/** Defines what the provider lends a browser strategy: the session to read and watch, and a silent re-read. */
export interface AuthStrategyHost<TUser = unknown> {
  /** Reads the current snapshot. */
  readonly getSession: () => AuthSession<TUser>;

  /** Receives every snapshot after it is applied; returns a disposer. */
  readonly subscribe: (listener: (session: AuthSession<TUser>) => void) => () => void;

  /**
   * Re-reads the user without leaving a settled session, so a background check never unmounts the page.
   * @remarks Signed out expires the session, a failure keeps it, and `forbidden` settles anonymous.
   */
  readonly revalidate: (options?: AuthRevalidateOptions) => Promise<Result<TUser | null, AppError>>;
}

/** Defines the pluggable transport of a session: how the user is resolved, established and torn down. */
export interface AuthStrategy<TUser = unknown, TSignInInput = unknown> {
  /** Resolves the current user; a successful `null` means signed out and a failure settles anonymous. */
  resolveUser(context: AuthResolveContext): Promise<Result<TUser | null, AppError>>;

  /** Establishes a session; a successful user authenticates, `null` leaves the state, as redirects do. */
  signIn?(
    input: TSignInInput,
    context: AuthResolveContext,
  ): Promise<Result<TUser | null | void, AppError>> | Result<TUser | null | void, AppError>;

  /** Tears the session down (server sign-out, token revoke) — state flips to anonymous regardless. */
  signOut?(context: AuthResolveContext): Promise<Result<void, AppError>> | Result<void, AppError>;

  /** Reacts to a bridged 401 (e.g. clears a stored bearer token) just before the session flips to anonymous. */
  onUnauthorized?(): void;

  /** Starts work needing the live session once mounted; the returned disposer runs on unmount or replacement. */
  connect?(host: AuthStrategyHost<TUser>): () => void;
}
