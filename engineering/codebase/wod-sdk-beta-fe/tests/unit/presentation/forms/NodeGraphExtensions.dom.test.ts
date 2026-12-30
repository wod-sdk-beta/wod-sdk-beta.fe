import { describe, expect, it } from 'vitest';
import { NodeGraphExtensions } from '@src/presentation/forms/nodeEditor/NodeGraphExtensions';

const box = { width: 160, height: 60 };
const bounds = { min: 0.25, max: 2 };

describe('NodeGraphExtensions', () => {
  it('draws an edge from the right side of its source to the left side of its target', () => {
    expect(NodeGraphExtensions.edgeShape({ x: 0, y: 0 }, { x: 300, y: 100 }, box)).toEqual({
      path: 'M160,30 C230,30 230,130 300,130',
      label: { x: 230, y: 74 },
    });
  });

  it('places one node and keeps the rest, the caller data included', () => {
    const nodes = [
      { id: 'a', x: 0, y: 0, data: { step: 1 } },
      { id: 'b', x: 5, y: 5 },
    ];
    const placed = NodeGraphExtensions.place(nodes, 'a', { x: 7, y: 8 });
    expect(placed).toEqual([{ id: 'a', x: 7, y: 8, data: { step: 1 } }, nodes[1]]);
    expect(placed[1]).toBe(nodes[1]);
    expect(nodes[0]).toMatchObject({ x: 0, y: 0 });
  });

  it('holds the anchor point still while it zooms, and stops at the bounds', () => {
    const view = { x: 10, y: 20, zoom: 1 };
    const zoomed = NodeGraphExtensions.zoom(view, 2, bounds, { x: 110, y: 120 });
    expect(zoomed).toEqual({ x: -90, y: -80, zoom: 2 });
    expect(NodeGraphExtensions.zoom(zoomed, 2, bounds, { x: 0, y: 0 })).toEqual(zoomed);
    expect(NodeGraphExtensions.zoom(view, 0.1, bounds)).toEqual({ x: 10, y: 20, zoom: 0.25 });
  });

  it('fits the graph into the editor, centred, without enlarging it', () => {
    const editor = { width: 480, height: 280 };
    expect(NodeGraphExtensions.fit([], box, editor, bounds)).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(NodeGraphExtensions.fit([{ id: 'a', x: 100, y: 100 }], box, editor, bounds)).toEqual({
      x: 60,
      y: 10,
      zoom: 1,
    });
    const wide = [
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 640, y: 0 },
    ];
    expect(NodeGraphExtensions.fit(wide, box, editor, bounds)).toEqual({ x: 40, y: 125, zoom: 0.5 });
  });
});
