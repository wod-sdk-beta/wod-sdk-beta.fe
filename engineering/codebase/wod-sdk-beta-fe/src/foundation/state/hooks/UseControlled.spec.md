# useControlled

Source: [UseControlled.ts](UseControlled.ts).

## Ownership

The value is controlled while `controlled` resolves to a defined value; `null` is a value, `undefined` is not.
Ownership follows the value, not the setup: `const x = ref<string>()` bound with `v-model="x"` starts `undefined`,
and a later write to `x` reaches the control. While `controlled` is `undefined` the control owns its state, seeded
from `default` (read once at setup); when an owner clears its value the control returns to `default`.

The rule is not "the prop is present in the vnode props", as `defineModel` decides: wrappers forward absent props
as present `undefined` (`v-bind="props"`), so a presence rule would freeze every wrapped control that is meant to
stay uncontrolled.

## Setting

`setValue` skips an equal value. Uncontrolled: it stores the value and calls `onChange`. Controlled: it only calls
`onChange`, and the owner decides. A parent that holds `undefined` and ignores `onChange` therefore still sees the edit;
a parent that must refuse an edit holds a defined value.

## Resetting

`reset()` requests the starting value through the same path as an edit:

| The caller passed                            | A reset asks for                                          |
| -------------------------------------------- | --------------------------------------------------------- |
| a `default*` prop, with or without a model   | that default, an empty one included                       |
| only a model with a defined value            | the value the model held at setup, as a native input does |
| neither, or a model that started `undefined` | the component's own fallback                              |

The composable tells a passed default from a fallback (`props.defaultValue ?? ''`) by the raw props of the component: the
seed is one of its `default*` props. A `null` default names nothing, so it counts as a fallback; so does a default the
component rewrites first, as `RangeSliderInput` sorts its ends.
