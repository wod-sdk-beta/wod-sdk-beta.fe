import { tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the CodeText rendering mode. */
export const CodeTextVariant = {
  /** Refers to inline code within a text run. */
  Inline: 'inline',
  /** Refers to a full-width block. */
  Block: 'block',
} as const;

export type CodeTextVariant = (typeof CodeTextVariant)[keyof typeof CodeTextVariant];

/** Defines the classes of code text per rendering mode. */
export const codeVariants = tv({
  base: 'font-mono text-sm',
  variants: {
    variant: {
      inline: 'rounded-sm bg-muted px-1 py-0.5 text-foreground',
      block: 'block w-full overflow-x-auto rounded-md bg-muted p-4 text-foreground',
    },
  },
  defaultVariants: {
    variant: CodeTextVariant.Inline,
  },
});

// Fails the typecheck when the enum and the recipe's keys drift apart.
const _assertCodeVariant: AssertExact<
  CodeTextVariant,
  NonNullable<VariantProps<typeof codeVariants>['variant']>
> = true;
void _assertCodeVariant;
