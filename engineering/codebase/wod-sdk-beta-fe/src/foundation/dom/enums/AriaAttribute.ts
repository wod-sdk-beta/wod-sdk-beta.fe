/** Defines an ARIA attribute name, in the DOM spelling; a typo would be silently inert. */
export const AriaAttribute = {
  /** Refers to the accessible name carried on the element itself. */
  Label: 'aria-label',

  /** Refers to the id list of elements naming this one. */
  LabelledBy: 'aria-labelledby',

  /** Refers to the id list of elements describing this one. */
  DescribedBy: 'aria-describedby',

  /** Refers to the flag hiding an element from the accessibility tree. */
  Hidden: 'aria-hidden',

  /** Refers to the disabled state announced without removing focusability. */
  Disabled: 'aria-disabled',

  /** Refers to the selected state of an option or tab. */
  Selected: 'aria-selected',

  /** Refers to the expanded state of a disclosure or combobox. */
  Expanded: 'aria-expanded',

  /** Refers to the required state of a form control. */
  Required: 'aria-required',

  /** Refers to the busy state of a region loading its content. */
  Busy: 'aria-busy',

  /** Refers to the announcement priority of a live region. */
  Live: 'aria-live',

  /** Refers to the id of the row a focused composite highlights. */
  ActiveDescendant: 'aria-activedescendant',

  /** Refers to the direction of a composite widget. */
  Orientation: 'aria-orientation',

  /** Refers to the validation state of a control. */
  Invalid: 'aria-invalid',

  /** Refers to the pressed state of a toggle button. */
  Pressed: 'aria-pressed',

  /** Refers to the type of popup opened by an element. */
  HasPopup: 'aria-haspopup',

  /** Refers to a localized description of an element's role. */
  RoleDescription: 'aria-roledescription',

  /** Refers to the minimum value of a range widget. */
  ValueMin: 'aria-valuemin',

  /** Refers to the maximum value of a range widget. */
  ValueMax: 'aria-valuemax',

  /** Refers to the current value of a range widget. */
  ValueNow: 'aria-valuenow',
} as const;

export type AriaAttribute = (typeof AriaAttribute)[keyof typeof AriaAttribute];
