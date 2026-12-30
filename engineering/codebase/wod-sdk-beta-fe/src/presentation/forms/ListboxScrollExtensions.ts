/** Extends a scrolling list of rows. */
export const ListboxScrollExtensions = {
  /** Scrolls the list until a row is in sight, and nothing around it: `scrollIntoView` would move the page too. */
  reveal(list: HTMLElement, row: HTMLElement): void {
    const top = row.offsetTop - (row.offsetParent === list ? 0 : list.offsetTop);
    const bottom = top + row.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  },
} as const;
