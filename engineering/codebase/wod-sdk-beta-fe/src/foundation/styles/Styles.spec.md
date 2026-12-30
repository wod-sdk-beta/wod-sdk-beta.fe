# Styles

## Notes on `HitAreas.ts`

Contains the classes of the invisible hit area a coarse pointer (a finger) takes on a target: a pseudo-element
centred on the target, as large as its box and never smaller than 44 x 44px. The reach grows while the box, its
mark, icon and text stay where a mouse sees them; a fine pointer gets no pseudo-element at all.

The target must be positioned (`relative`, or `absolute` already) and must not clip its own overflow, or the hit
area is cut to the box. A container whose targets sit closer than 44px sets `--coarse-hit-gap` to its gap plus
its targets' two borders (the percentages read a target's padding box, so a 1px border adds 2px): each
side then grows by `min((44 - box) / 2, gap / 2)`, so neighbours never share a tap. `--coarse-hit-gap-x` or
`--coarse-hit-gap-y` caps one axis only (a row of tabs caps the width, a column of rows the height) and wins over
`--coarse-hit-gap` on its axis. Unset, the floor is 44px.
The floor is written out in full in each class, since Tailwind reads class names from the source text.
