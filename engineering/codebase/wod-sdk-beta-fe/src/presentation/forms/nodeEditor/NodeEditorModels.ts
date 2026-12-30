/** Defines one box of the graph. */
export interface NodeEditorNode {
  /** The node's identity, which edges name. */
  readonly id: string;

  /** The left edge, in graph px. */
  readonly x: number;

  /** The top edge, in graph px. */
  readonly y: number;

  /** The caller's own data, untouched by the editor. */
  readonly data?: Record<string, unknown>;

  /** The caption. Default the id; the `node` slot takes richer content. */
  readonly label?: string | number;
}

/** Defines one connection, drawn from the source's right side to the target's left side. */
export interface NodeEditorEdge {
  /** The edge's identity, and its accessible name while it has no label. */
  readonly id: string;

  /** The id of the node the edge leaves. */
  readonly source: string;

  /** The id of the node the edge enters. */
  readonly target: string;

  /** The caption at the middle of the curve. */
  readonly label?: string | number;
}
