/** Defines an intrinsic element tag name. */
export const HtmlElement = {
  /** Refers to a `<span>` element. */
  Span: 'span',
  /** Refers to a `<div>` element. */
  Div: 'div',
  /** Refers to a `<p>` element. */
  P: 'p',
  /** Refers to an `<h1>` element. */
  H1: 'h1',
  /** Refers to an `<h2>` element. */
  H2: 'h2',
  /** Refers to an `<h3>` element. */
  H3: 'h3',
  /** Refers to an `<h4>` element. */
  H4: 'h4',
  /** Refers to an `<h5>` element. */
  H5: 'h5',
  /** Refers to an `<h6>` element. */
  H6: 'h6',
  /** Refers to a `<section>` element. */
  Section: 'section',
  /** Refers to an `<article>` element. */
  Article: 'article',
  /** Refers to a `<header>` element. */
  Header: 'header',
  /** Refers to an `<aside>` element. */
  Aside: 'aside',
  /** Refers to a `<main>` element. */
  Main: 'main',
  /** Refers to a `<ul>` element. */
  Ul: 'ul',
  /** Refers to an `<ol>` element. */
  Ol: 'ol',
  /** Refers to an `<li>` element. */
  Li: 'li',
  /** Refers to a `<button>` element. */
  Button: 'button',
  /** Refers to an `<a>` (anchor) element. */
  Anchor: 'a',
} as const;

export type HtmlElement = (typeof HtmlElement)[keyof typeof HtmlElement];
