import { ButtonSize, type ButtonProps } from '@src/presentation/actions/button';
import type { ToggleInputProps } from '@src/presentation/forms/toggleInput';
import { AvatarSize, type AvatarProps } from '@src/presentation/display/avatar';
import { CheckboxInputSize, type CheckboxInputProps } from '@src/presentation/forms/checkboxInput';
// @ts-expect-error the size-union type left foundation/styles with the resolvers
import type { SizeUnion } from '@src/foundation/styles';
// @ts-expect-error the colour-override type left foundation/styles with the resolvers
import type { ColorProp } from '@src/foundation/styles';

/* Compiled by vue-tsc: Button, ToggleInput, Avatar and CheckboxInput take presets only. Each `@ts-expect-error`
   marks a prop the SDK dropped; an unused directive means the knob came back. */

const ok: ButtonProps = { size: ButtonSize.Lg, tone: 'danger', shape: 'pill' };

// @ts-expect-error a raw number is not a size step
const rawNumber: ButtonProps = { size: 36 };

// @ts-expect-error a CSS string is not a size step
const rawString: ButtonProps = { size: '3rem' };

// @ts-expect-error a box object is not a size step
const boxObject: ButtonProps = { size: { width: 40 } };

// @ts-expect-error `padding` rides on the size step
const padding: ButtonProps = { padding: 'md' };

// @ts-expect-error `radius` rides on the shape
const radius: ButtonProps = { radius: 'lg' };

// @ts-expect-error `width` belongs to the layout cell or `isFullWidth`
const width: ButtonProps = { width: 40 };

// @ts-expect-error `minWidth` belongs to the layout cell
const minWidth: ButtonProps = { minWidth: '8rem' };

// @ts-expect-error `boxSize` is `shape="square"` or `"circle"`
const boxSize: ButtonProps = { boxSize: 40 };

// @ts-expect-error `color` is the `tone`
const color: ButtonProps = { color: '#f00' };

// @ts-expect-error `leadingSlot` is the `#leading` slot
const leadingSlot: ButtonProps = { leadingSlot: 'x' };

// @ts-expect-error `color` is the `tone`
const toggleColor: ToggleInputProps = { color: '#f00' };

const avatarOk: AvatarProps = { size: AvatarSize.Xxl };
const checkboxOk: CheckboxInputProps = { size: CheckboxInputSize.Sm };

// @ts-expect-error a raw number is not an avatar step
const avatarNumber: AvatarProps = { size: 48 };

// @ts-expect-error a CSS string is not an avatar step
const avatarString: AvatarProps = { size: '3rem' };

// @ts-expect-error a raw number is not a checkbox step
const checkboxNumber: CheckboxInputProps = { size: 20 };

// @ts-expect-error `color` is the `tone`
const checkboxColor: CheckboxInputProps = { color: '#f00' };

export type RemovedStyleExports = [SizeUnion<string>, ColorProp];

void [avatarOk, checkboxOk, avatarNumber, avatarString, checkboxNumber, checkboxColor];
void [ok, rawNumber, rawString, boxObject, padding, radius, width, minWidth, boxSize, color, leadingSlot, toggleColor];
