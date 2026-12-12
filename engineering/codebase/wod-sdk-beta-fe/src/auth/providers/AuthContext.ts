import type { AppError, Result } from '../../foundation/results';
import { inject, type InjectionKey } from 'vue';

import type { AuthStatus } from '../AuthSession';

/**
 * Defines the session API exposed by {@link useAuth}.
 *
 * The four state members are REACTIVE PROPERTIES — native getters over the provider's session ref,
 * not snapshots. Read them (`auth.status`, `auth.user`) in a template, a `computed`, or a `watch`
 * and they re-evaluate on every transition. Destructuring (`const { user } = useAuth()`) takes a
 * one-time copy and will not update — bind to the object instead.
 *
 * Getters rather than a `reactive()` wrapper on purpose: `reactive()` would hand back a deep proxy
 * of `user`, so `auth.user !== theUserTheAppPassedIn` and identity checks would silently fail.
 */
export interface AuthApi<TUser = unknown, TSignInInput = unknown> {
  /** The current machine phase (`unknown → resolving → authenticated | anonymous`). */
  readonly status: AuthStatus;

  /** The signed-in user, or `null` outside `authenticated`. */
  readonly user: TUser | null;

  /** Whether the session is settled and signed in. */
  readonly isAuthenticated: boolean;

  /** Whether the session has not settled yet (`unknown` or `resolving`) — render a splash, not the login gate. */
  readonly isPending: boolean;

  /**
   * Whether the server answered the session read with forbidden: someone is signed in but may not use this app. The
   * session is `anonymous`; render "no access", not the sign-in gate.
   */
  readonly isDenied: boolean;

  /**
   * The last session read's expected failure, or `null` after a read that succeeded. A failed first read settles
   * `anonymous` with it set -- render a retry, not the sign-in gate. Cleared by the next successful read, `signOut` and
   * `setUser`.
   */
  readonly failure: AppError | null;

  /**
   * Runs the strategy's sign-in. Resolves the user when the exchange returns one (state →
   * `authenticated`), or `null` when it doesn't (redirect flows navigate away). Expected failures are returned.
   */
  signIn(input?: TSignInInput): Promise<Result<TUser | null, AppError>>;

  /** Runs the strategy's sign-out — state flips to `anonymous` regardless; an `unauthorized` answer counts as done. */
  signOut(): Promise<Result<void, AppError>>;

  /**
   * Reads the session again. A settled session stays on screen while the read runs; from `unknown` it goes through
   * `resolving`. A found user replaces the session; no user ends a signed-in session as one expiry; `forbidden` settles
   * `anonymous` with `isDenied`; any other failure keeps the session and sets `failure`.
   */
  refresh(): Promise<Result<TUser | null, AppError>>;

  /** Applies an externally obtained user — e.g. a Google ID-token exchange. `null` flips to `anonymous`. */
  setUser(user: TUser | null): void;
}

/**
 * One untyped `InjectionKey` backs every generic instantiation; `useAuth<TUser>()` re-narrows it.
 *
 * Deliberately NOT re-exported from `index.ts` — the context stays module-private.
 */
export const AuthKey: InjectionKey<AuthApi<unknown, unknown>> = Symbol('wod.auth');

/** Accesses the session API. Must be used within an {@link AuthProvider}; `TUser` re-narrows the provider's generic. */
export function useAuth<TUser = unknown, TSignInInput = unknown>(): AuthApi<TUser, TSignInInput> {
  const context = inject(AuthKey, null);
  if (context === null) throw new Error('useAuth must be used within an AuthProvider.');
  return context as AuthApi<TUser, TSignInInput>;
}
