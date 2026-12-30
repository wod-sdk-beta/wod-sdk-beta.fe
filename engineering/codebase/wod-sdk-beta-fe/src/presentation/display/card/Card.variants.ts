/** Contains the classes of a card holding a `CardLink`: they position its stretched hit area and draw its ring. */
export const CardLinkHostClass =
  'has-[[data-card-link]]:relative has-[[data-card-link]:focus-visible]:outline-2 ' +
  'has-[[data-card-link]:focus-visible]:outline-offset-2 has-[[data-card-link]:focus-visible]:outline-ring';

/** Contains the classes of the link stretched over the nearest positioned ancestor. */
export const CardStretchedLinkClass = "outline-none after:absolute after:inset-0 after:content-['']";
