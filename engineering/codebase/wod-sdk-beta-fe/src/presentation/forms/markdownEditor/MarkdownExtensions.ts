import { Marked } from 'marked';
import {
  Bold,
  Code as CodeIcon,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List as ListIcon,
  Quote as QuoteIcon,
} from 'lucide-vue-next';
import { UrlExtensions } from '../../../foundation/dom';
import type { IconAdapter } from '../../../foundation/icons';
import { TextSelectionExtensions, type TextSelection } from '../TextSelection';

/** Defines one button of the formatting toolbar. */
export interface MarkdownAction {
  /** The message key of its name, after `MarkdownEditor.`. */
  readonly key: string;

  /** The English name. */
  readonly label: string;

  readonly icon: IconAdapter;

  /** Returns the text with the format applied, and what to select in it. */
  readonly apply: (selection: TextSelection) => TextSelection;
}

/** Contains the character entities that make text inert in HTML. */
const HtmlEntities: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** The characters HTML reads as markup. */
const HtmlCharactersRegex = /[&<>"']/g;

/** Builds the action that puts marks around the selection. */
function wrap(before: string, after: string): MarkdownAction['apply'] {
  return ({ value, start, end }) => ({
    value: value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end),
    start: start + before.length,
    end: end + before.length,
  });
}

/** Builds the action that puts a mark before every selected line. */
function prefixLines(prefix: string): MarkdownAction['apply'] {
  return ({ value, start, end }) => {
    const from = TextSelectionExtensions.lineStart(value, start);
    const lineEnd = value.indexOf('\n', end);
    const to = lineEnd === -1 ? value.length : lineEnd;
    const lines = value
      .slice(from, to)
      .split('\n')
      .map((line) => prefix + line)
      .join('\n');
    return {
      value: value.slice(0, from) + lines + value.slice(to),
      start: from + prefix.length,
      end: from + lines.length,
    };
  };
}

/** Extends Markdown text with the toolbar's edits and the safe preview. */
export const MarkdownExtensions = {
  /** Contains the toolbar's actions, in display order. */
  Actions: [
    { key: 'h1', label: 'Heading 1', icon: Heading1, apply: prefixLines('# ') },
    { key: 'h2', label: 'Heading 2', icon: Heading2, apply: prefixLines('## ') },
    { key: 'bold', label: 'Bold', icon: Bold, apply: wrap('**', '**') },
    { key: 'italic', label: 'Italic', icon: Italic, apply: wrap('*', '*') },
    { key: 'code', label: 'Inline code', icon: CodeIcon, apply: wrap('`', '`') },
    { key: 'link', label: 'Link', icon: Link2, apply: wrap('[', '](https://)') },
    { key: 'list', label: 'List', icon: ListIcon, apply: prefixLines('- ') },
    { key: 'quote', label: 'Blockquote', icon: QuoteIcon, apply: prefixLines('> ') },
  ] as ReadonlyArray<MarkdownAction>,

  /** Escapes text for use in HTML. */
  escapeHtml(text: string): string {
    return text.replace(HtmlCharactersRegex, (character) => HtmlEntities[character]!);
  },

  /** Builds the preview's renderer: raw HTML shows as text, and a link or image keeps an allowed address only. */
  createPreview(showImages: boolean): Marked {
    const { escapeHtml } = MarkdownExtensions;
    const titleAttribute = (title: string | null | undefined): string => (title ? ` title="${escapeHtml(title)}"` : '');

    return new Marked({
      renderer: {
        html: ({ text }) => escapeHtml(text),
        link({ href, title, tokens }) {
          const url = UrlExtensions.safeNavigation(href);
          const text = this.parser.parseInline(tokens);
          return url === undefined ? text : `<a href="${escapeHtml(url)}"${titleAttribute(title)}>${text}</a>`;
        },
        image({ href, title, text }) {
          const url = showImages ? UrlExtensions.safeResource(href) : undefined;
          if (url === undefined) return escapeHtml(text);
          return `<img src="${escapeHtml(url)}" alt="${escapeHtml(text)}"${titleAttribute(title)}>`;
        },
      },
    });
  },
} as const;
