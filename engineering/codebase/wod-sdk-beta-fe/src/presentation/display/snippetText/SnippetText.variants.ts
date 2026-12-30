import { CodeTextVariant } from '../codeText/CodeText.variants';

/** Contains the root's direction and gap per layout. */
export const SnippetTextRootClass: Readonly<Record<CodeTextVariant, string>> = {
  [CodeTextVariant.Inline]: 'gap-2',
  [CodeTextVariant.Block]: 'flex-col gap-0',
};

/** Contains the classes of the copy button over the code, before its place. */
export const SnippetTextButtonClass = [
  'absolute right-2 h-7 w-7 rounded text-muted-foreground focus-visible:ring-offset-0',
  'hover:bg-background active:bg-background hover:text-foreground active:text-foreground',
];

/** Contains the copy button's place per layout. */
export const SnippetTextButtonPlaceClass: Readonly<Record<CodeTextVariant, string>> = {
  [CodeTextVariant.Inline]: 'top-1/2 -translate-y-1/2',
  [CodeTextVariant.Block]: 'top-2',
};
