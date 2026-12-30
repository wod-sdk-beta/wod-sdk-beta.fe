/** Defines a mention being typed: where its trigger sits and what follows it. */
export interface ActiveMention {
  /** The offset of the trigger in the text. */
  readonly start: number;

  /** The text between the trigger and the caret. */
  readonly query: string;
}

/** Defines a text after a pick replaced the typed mention. */
export interface MentionInsertion {
  /** The new text. */
  readonly text: string;

  /** The offset the caret goes to, past the pick and its space. */
  readonly caret: number;
}

/** Extends a text with the mentions typed into it. */
export const MentionExtensions = {
  /** @internal Matches any whitespace. */
  WhitespaceRegex: /\s/,

  /** Finds the mention the caret is in: a trigger at the start or after whitespace, then no whitespace. */
  find(text: string, caret: number, trigger: string): ActiveMention | null {
    const before = text.slice(0, caret);
    const start = before.lastIndexOf(trigger);
    if (start < 0 || (start > 0 && !MentionExtensions.WhitespaceRegex.test(before[start - 1]!))) return null;
    const query = before.slice(start + trigger.length);
    return MentionExtensions.WhitespaceRegex.test(query) ? null : { start, query };
  },

  /** Replaces the typed mention, trigger to caret, with `picked` and a space. */
  insert(text: string, mention: ActiveMention, caret: number, picked: string): MentionInsertion {
    const after = text.slice(caret);
    const spacer = after.startsWith(' ') ? '' : ' ';
    return {
      text: `${text.slice(0, mention.start)}${picked}${spacer}${after}`,
      caret: mention.start + picked.length + spacer.length,
    };
  },
} as const;
