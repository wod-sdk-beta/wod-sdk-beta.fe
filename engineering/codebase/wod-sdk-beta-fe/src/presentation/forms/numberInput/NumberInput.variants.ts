/** Contains the classes of the number field: room for the stepper buttons at its end, and no native spinner. */
export const NumberInputFieldClass =
  'pe-12 pointer-coarse:pe-18 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

/** Contains the classes of a stepper button; under a coarse pointer its hit area reaches past the box. */
export const NumberInputStepperClass =
  "relative grid h-7 w-6 place-items-center rounded text-muted-foreground hover:bg-muted active:bg-muted disabled:opacity-50 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2.5 pointer-coarse:after:-inset-y-2 pointer-coarse:after:content-['']";
