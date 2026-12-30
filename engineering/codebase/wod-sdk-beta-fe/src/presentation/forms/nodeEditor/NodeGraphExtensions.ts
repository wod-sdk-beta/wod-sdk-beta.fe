/* The geometry of `NodeEditor`: where nodes, edges and the view sit. */
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import type { NodeEditorNode } from './NodeEditorModels';

/** Defines the pan offset, in screen px, and the zoom of the graph. */
export interface NodeEditorViewport {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

/** Defines a width and a height in px: of one node box, or of the editor. */
export interface NodeEditorSize {
  readonly width: number;
  readonly height: number;
}

/** Defines the lowest and highest zoom the view takes. */
export interface NodeEditorZoomBounds {
  readonly min: number;
  readonly max: number;
}

/** Defines a point, or a distance along both axes. */
export interface NodeEditorPoint {
  readonly x: number;
  readonly y: number;
}

/** Defines the curve of an edge and the place of its label. */
export interface NodeEditorEdgeShape {
  readonly path: string;
  readonly label: NodeEditorPoint;
}

/** Extends the node graph with its geometry. */
export const NodeGraphExtensions = {
  /** @internal The space kept around the graph by `fit`, in screen px. */
  FitPadding: 40,

  /** @internal The distance an edge label sits above its curve, in graph px. */
  EdgeLabelGap: 6,

  /** Returns a copy of the nodes with one of them at a new place. */
  place(nodes: ReadonlyArray<NodeEditorNode>, id: string, point: NodeEditorPoint): ReadonlyArray<NodeEditorNode> {
    return nodes.map((node) => (node.id === id ? { ...node, x: point.x, y: point.y } : node));
  },

  /** Draws the curve from the right side of one node to the left side of another. */
  edgeShape(source: NodeEditorPoint, target: NodeEditorPoint, box: NodeEditorSize): NodeEditorEdgeShape {
    const start = { x: source.x + box.width, y: source.y + box.height / 2 };
    const end = { x: target.x, y: target.y + box.height / 2 };
    const middle = (start.x + end.x) / 2;
    return {
      path: `M${start.x},${start.y} C${middle},${start.y} ${middle},${end.y} ${end.x},${end.y}`,
      label: { x: middle, y: (start.y + end.y) / 2 - NodeGraphExtensions.EdgeLabelGap },
    };
  },

  /** Returns the view zoomed by a factor inside the bounds, holding one screen point still; by default the origin. */
  zoom(
    view: NodeEditorViewport,
    factor: number,
    bounds: NodeEditorZoomBounds,
    anchor?: NodeEditorPoint,
  ): NodeEditorViewport {
    const zoom = NumberExtensions.clamp(view.zoom * factor, bounds.min, bounds.max);
    if (!anchor) return { ...view, zoom };
    const ratio = zoom / view.zoom;
    return { zoom, x: anchor.x - (anchor.x - view.x) * ratio, y: anchor.y - (anchor.y - view.y) * ratio };
  },

  /** Returns the view that centres the whole graph in the editor, never above its natural size. */
  fit(
    nodes: ReadonlyArray<NodeEditorNode>,
    box: NodeEditorSize,
    editor: NodeEditorSize,
    bounds: NodeEditorZoomBounds,
  ): NodeEditorViewport {
    if (nodes.length === 0) return { x: 0, y: 0, zoom: 1 };

    const left = Math.min(...nodes.map((node) => node.x));
    const top = Math.min(...nodes.map((node) => node.y));
    const width = Math.max(...nodes.map((node) => node.x + box.width)) - left;
    const height = Math.max(...nodes.map((node) => node.y + box.height)) - top;

    const room = {
      width: editor.width - NodeGraphExtensions.FitPadding * 2,
      height: editor.height - NodeGraphExtensions.FitPadding * 2,
    };
    const zoom = NumberExtensions.clamp(Math.min(room.width / width, room.height / height, 1), bounds.min, bounds.max);
    return {
      zoom,
      x: NodeGraphExtensions.FitPadding - left * zoom + (room.width - width * zoom) / 2,
      y: NodeGraphExtensions.FitPadding - top * zoom + (room.height - height * zoom) / 2,
    };
  },
} as const;
