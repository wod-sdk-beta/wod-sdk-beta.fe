// Ranks commands for a palette's filter box by title, keywords and group, never by description.

import type { Command } from './Command';

/** The rank of a command the query excludes — compare against this to test a match. */
export const NoMatch = Number.POSITIVE_INFINITY;

/** Defines the tier a command match landed in; a lower one sorts first. */
export const CommandMatchRank = {
  /** Refers to a title that starts with the query. */
  TitlePrefix: 0,
  /** Refers to a title that contains the query after its start. */
  TitleSubstring: 1,
  /** Refers to a keyword that contains the query. */
  Keyword: 2,
  /** Refers to a group label that contains the query. */
  Group: 3,
} as const;

export type CommandMatchRank = (typeof CommandMatchRank)[keyof typeof CommandMatchRank];

/** Returns the {@link CommandMatchRank} of a command for a query, or {@link NoMatch}. */
export function rankCommand(command: Command, query: string): number {
  const needle = query.trim().toLowerCase();
  if (needle === '') return CommandMatchRank.TitlePrefix;

  const title = command.title.toLowerCase();
  if (title.startsWith(needle)) return CommandMatchRank.TitlePrefix;
  if (title.includes(needle)) return CommandMatchRank.TitleSubstring;

  const keywords = command.keywords;
  if (keywords !== undefined && keywords.some((keyword) => keyword.toLowerCase().includes(needle))) {
    return CommandMatchRank.Keyword;
  }

  const group = command.group;
  if (group !== undefined && group.toLowerCase().includes(needle)) return CommandMatchRank.Group;

  return NoMatch;
}

/**
 * Filters and sorts commands by match rank; an empty query returns the input itself.
 * @remarks Availability is not applied; pass `registry.available()` to hide blocked commands.
 */
export function searchCommands(commands: ReadonlyArray<Command>, query: string): ReadonlyArray<Command> {
  if (query.trim() === '') return commands;

  const matches: Array<{ readonly command: Command; readonly rank: number; readonly index: number }> = [];
  commands.forEach((command, index) => {
    const rank = rankCommand(command, query);
    if (rank !== NoMatch) matches.push({ command, rank, index });
  });

  matches.sort((left, right) => left.rank - right.rank || left.index - right.index);
  return matches.map((match) => match.command);
}
