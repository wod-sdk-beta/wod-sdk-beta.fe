/** Returns `''` for a true condition and `undefined` else, so Vue removes the `data-*` attribute. */
export function dataAttr(condition: boolean | undefined): '' | undefined {
  return condition ? '' : undefined;
}
