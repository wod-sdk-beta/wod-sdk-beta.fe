import { describe, expect, it } from 'vitest';
import * as forms from '@src/presentation/forms';

/* Recipes, compound contexts and component-private values are internal; a symbol has one export site. */

const Private = [
  'CheckboxGroupKey',
  'RadioGroupKey',
  'ToggleGroupKey',
  'useCheckboxGroup',
  'useRadioGroup',
  'useEditableContext',
  'useSortableRoot',
  'useSortableItem',
  'ListboxPickerItemState',
  'DefaultPickerSize',
  'PickerElement',
  'EmojiPickerSizes',
  'resolveElementSize',
  'CategoryOrder',
  'CategoryDisplays',
  'RecentCategory',
  'EmojiRecentsKey',
  'CenterEmojiSizeDisplays',
  'DefaultMaxPreviewGlyph',
  'PhoneCountries',
  'ImageEditFormat',
  'ImageEditIssue',
  'ImageEditRecipeExtensions',
  'InputState',
];

describe('the presentation/forms barrel', () => {
  it('exports no recipe', () => {
    expect(Object.keys(forms).filter((name) => name.endsWith('Variants'))).toEqual([]);
  });

  it('exports no internal value', () => {
    expect(Private.filter((name) => name in forms)).toEqual([]);
  });

  it('keeps the values a consumer sets or reads', () => {
    for (const name of ['CategoryNavVariant', 'EmojiTileShape', 'DefaultEmojiSize', 'useWizard', 'ToggleInputElement'])
      expect(forms, name).toHaveProperty(name);
  });
});
