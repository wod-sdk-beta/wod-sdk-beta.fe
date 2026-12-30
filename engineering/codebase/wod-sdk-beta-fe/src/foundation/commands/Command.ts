// The framework-free command contract; `icon` and `context` stay `unknown` to keep presentation out.

import type { Result } from '../results';

/** The opaque payload handed to a command's `run` — apps narrow it inside their own handler (`ctx as MyCtx`). */
export type CommandContext = unknown;

/** Describes one invocable action — the unit a palette lists, a menu renders, and a chord triggers. */
export interface Command {
  /** The stable identity. Re-registering the same `id` replaces the prior entry, so keep it constant across renders. */
  readonly id: string;

  /** The human label — the primary search field and the text a palette row shows. */
  readonly title: string;

  /** Optional supporting text for the row. Deliberately NOT searched: a long description matches nearly every query. */
  readonly description?: string;

  /** Optional grouping label (`Navigation`, `Editor`) — used for section headers and searched at the lowest rank. */
  readonly group?: string;

  /** Extra search terms that don't belong in the title (`['theme', 'appearance']` for "Toggle dark mode"). */
  readonly keywords?: ReadonlyArray<string>;

  /** The chord in `foundation/shortcuts` syntax, such as `mod+k`. */
  readonly shortcut?: string;

  /** Optional icon slot, intentionally untyped — the render site casts it to its icon component type. */
  readonly icon?: unknown;

  /** Reports availability on every read; keep it cheap and free of side effects. */
  readonly when?: () => boolean;

  /** Hard off-switch — `false` hides the command from `available()` regardless of `when`. Defaults to `true`. */
  readonly isEnabled?: boolean;

  /** Expected failures return Result; total handlers may return void. Programmer exceptions remain exceptional. */
  readonly run: (context?: CommandContext) => void | Result | Promise<void | Result>;
}

/** Reports whether a command may run now: `isEnabled` is not false and `when` passes. */
export function isCommandAvailable(command: Command): boolean {
  if (command.isEnabled === false) return false;
  return command.when === undefined || command.when();
}
