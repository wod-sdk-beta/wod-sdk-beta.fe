import type { AppError, Result } from '../../foundation/results';
import { inject, type InjectionKey } from 'vue';

import type { AuthStatus } from '../AuthSession';

/** Defines the session API of {@link useAuth}; its state members are live getters, so never destructure it. */
export interface AuthApi<TUser = unknown, TSignInInput = unknown> {
  /** The current machine phase (`unknown → resolving → authenticated | anonymous`). */
  readonly status: AuthStatus;

  /** The signed-in user, or `null` outside `authenticated`. */
  readonly user: TUser | null;

  /** Whether the session is settled and signed in. */
  readonly isAuthenticated: boolean;

  /** Whether the session has not settled yet (`unknown` or `resolving`) — render a splash, not the login gate. */
  readonly isPending: boolean;

  /** Whether the server forbade the session read; render "no access", not the sign-in gate. */
  readonly isDenied: boolean;

  /** The last session read's failure; render a retry. A read or sign-in that succeeds, or a sign-out, clears it. */
  readonly failure: AppError | null;

  /** Runs the strategy's sign-in; `null` when it navigates away instead of returning a user. */
  signIn(input?: TSignInInput): Promise<Result<TUser | null, AppError>>;

  /** Runs the strategy's sign-out — state flips to `anonymous` regardless; an `unauthorized` answer counts as done. */
  signOut(): Promise<Result<void, AppError>>;

  /** Reads the session again, keeping a settled one on screen; a failure keeps it and sets `failure`. */
  refresh(): Promise<Result<TUser | null, AppError>>;

  /** Applies an externally obtained user — e.g. a Google ID-token exchange. `null` flips to `anonymous`. */
  setUser(user: TUser | null): void;
}

/** One untyped key for every instantiation, not exported from the barrel. */
export const AuthKey: InjectionKey<AuthApi<unknown, unknown>> = Symbol('wod.auth');

/** Accesses the session API. Must be used within an {@link AuthProvider}; `TUser` re-narrows the provider's generic. */
export function useAuth<TUser = unknown, TSignInInput = unknown>(): AuthApi<TUser, TSignInInput> {
  const context = inject(AuthKey, null);
  if (context === null) throw new Error('useAuth must be used within an AuthProvider.');
  return context as AuthApi<TUser, TSignInInput>;
}
