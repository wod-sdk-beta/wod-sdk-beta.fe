<script lang="ts">
import { Key } from '../../../foundation/dom';
import type { NodeEditorEdge, NodeEditorNode } from './NodeEditorModels';
import type { NodeEditorPoint } from './NodeGraphExtensions';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines the words of the built-in controls. */
export interface NodeEditorLabels {
  readonly selectNode: string;
  readonly left: string;
  readonly right: string;
  readonly up: string;
  readonly down: string;
  readonly zoomIn: string;
  readonly zoomOut: string;
  readonly fit: string;
}

/** Defines props for the node graph editor. */
export interface NodeEditorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The words of the built-in controls; one left out follows the locale. */
  readonly labels?: Partial<NodeEditorLabels>;

  /** The nodes, owned by the caller. */
  readonly nodes: ReadonlyArray<NodeEditorNode>;

  /** The connections; one that names a missing node is not drawn. Default none. */
  readonly edges?: ReadonlyArray<NodeEditorEdge>;

  /** The node box width in px. Default `160`. */
  readonly nodeWidth?: number;

  /** The node box height in px. Default `60`. */
  readonly nodeHeight?: number;

  /** The lower zoom bound. Default `0.25`. */
  readonly minZoom?: number;

  /** The upper zoom bound. Default `2`. */
  readonly maxZoom?: number;

  /** Blocks every edit and edge press; the view still pans and zooms. Falls back to the field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Blocks every edit; edges and the view still answer. Falls back to the field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The editor's id. Default the surrounding field's. */
  readonly id?: string;
}

/** Contains the English words of the built-in controls. */
const DefaultLabels: NodeEditorLabels = {
  selectNode: 'Node to move',
  left: 'Move node left',
  right: 'Move node right',
  up: 'Move node up',
  down: 'Move node down',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit view',
};

/** The distance one arrow key or movement button moves a node, in graph px. */
const MoveStep = 10;

/** The zoom factor of one wheel notch. */
const WheelZoomFactor = 1.1;

/** The zoom factor of one press on a zoom button. */
const ButtonZoomFactor = 1.2;

/** Maps an arrow key to the way it moves a node: a graph has a left and a right, whatever the page reads. */
const ArrowMoves: Readonly<Record<string, NodeEditorPoint>> = {
  [Key.ArrowLeft]: { x: -MoveStep, y: 0 },
  [Key.ArrowRight]: { x: MoveStep, y: 0 },
  [Key.ArrowUp]: { x: 0, y: -MoveStep },
  [Key.ArrowDown]: { x: 0, y: MoveStep },
};

/** Contains the movement buttons in display order. */
const MoveControls = [
  { label: 'left', glyph: '←', move: ArrowMoves[Key.ArrowLeft]! },
  { label: 'right', glyph: '→', move: ArrowMoves[Key.ArrowRight]! },
  { label: 'up', glyph: '↑', move: ArrowMoves[Key.ArrowUp]! },
  { label: 'down', glyph: '↓', move: ArrowMoves[Key.ArrowDown]! },
] as const satisfies ReadonlyArray<{ label: keyof NodeEditorLabels; glyph: string; move: NodeEditorPoint }>;

/** The controls a press belongs to, rather than to the node or the canvas under them. */
const InteractiveSelector = 'button, input, select, textarea, a';

/** Defines what a drag moves, the view or one node, and the place it had at the press. */
type DragTarget = { readonly origin: NodeEditorPoint } & (
  { readonly kind: 'pan' } | { readonly kind: 'node'; readonly nodeId: string }
);

/** Defines the drag in progress, with its pointer and where that one was pressed. */
type Drag = DragTarget & { readonly pointerId: number; readonly start: NodeEditorPoint };
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { Maximize, Minus, Plus } from 'lucide-vue-next';
import { ButtonType, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { cn, useRootAttrs } from '../../../foundation/styles';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import {
  MoveControlClass,
  MoveControlsClass,
  NodeBoxClass,
  NodeEditorClass,
  ViewControlClass,
  ViewControlsClass,
} from './NodeEditor.variants';
import { NodeGraphExtensions, type NodeEditorViewport } from './NodeGraphExtensions';

/** Renders a pannable, wheel-zoomable node graph whose nodes move by drag, arrow key or button. */
defineOptions({ name: 'NodeEditor', inheritAttrs: false });

const props = withDefaults(defineProps<NodeEditorProps>(), {
  edges: () => [],
  nodeWidth: 160,
  nodeHeight: 60,
  minZoom: 0.25,
  maxZoom: 2,
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Requests the full node list after a drag, arrow key or movement button. */
  'update:nodes': [nodes: ReadonlyArray<NodeEditorNode>];
  /** Fires when the reader presses an edge, with that edge. */
  'edge-click': [edge: NodeEditorEdge];
}>();

defineSlots<{
  /** Replaces a node's box. Falls back to the default card with its `label` or `id`. */
  node(props: { node: NodeEditorNode }): unknown;
}>();

const locale = useLocale();
const control = useFieldControl(props, { isHost: true, hasReadOnlyHint: true });
const { classes } = useRootAttrs(() => NodeEditorClass);
const el = useTemplateRef<HTMLDivElement>('el');

const viewport = ref<NodeEditorViewport>({ x: 0, y: 0, zoom: 1 });
const selectedNodeId = ref<string>();

/** Not a ref: nothing renders off it. */
let drag: Drag | null = null;

const labels = computed<NodeEditorLabels>(() => {
  const words = Object.entries(DefaultLabels).map(([key, text]) => [
    key,
    locale.t(`NodeEditor.${key}`, undefined, text),
  ]);
  const own = Object.entries(props.labels ?? {}).filter(([, text]) => text !== undefined);
  return Object.fromEntries([...words, ...own]) as unknown as NodeEditorLabels;
});

const box = computed(() => ({ width: props.nodeWidth, height: props.nodeHeight }));
const zoomBounds = computed(() => ({ min: props.minZoom, max: props.maxZoom }));

/** The node the movement buttons act on: the one last focused or chosen, else the first. */
const selectedNode = computed(() => props.nodes.find((node) => node.id === selectedNodeId.value) ?? props.nodes[0]);

/** The edges whose two nodes exist, with their curves. */
const drawnEdges = computed(() => {
  const nodesById = new Map(props.nodes.map((node) => [node.id, node]));
  return props.edges.flatMap((edge) => {
    const source = nodesById.get(edge.source);
    const target = nodesById.get(edge.target);
    return source && target ? [{ edge, shape: NodeGraphExtensions.edgeShape(source, target, box.value) }] : [];
  });
});

const strokeWidth = computed(() => 2 / viewport.value.zoom);
const edgeLabelStyle = computed(() => ({ fontSize: `${10 / viewport.value.zoom}px` }));
const transformStyle = computed(() => ({
  transform: `translate(${viewport.value.x}px, ${viewport.value.y}px) scale(${viewport.value.zoom})`,
}));

/* Drops a node drag the lock interrupts, so releasing the lock does not resume it. */
watch(
  () => control.isInactive,
  (isInactive) => {
    if (isInactive && drag?.kind === 'node') drag = null;
  },
  { flush: 'sync' },
);

/** Names a node: its label, else its id. */
function nodeName(node: NodeEditorNode): string {
  return String(node.label ?? node.id);
}

function nodeStyle(node: NodeEditorNode): Record<string, string> {
  return {
    left: `${node.x}px`,
    top: `${node.y}px`,
    width: `${props.nodeWidth}px`,
    height: `${props.nodeHeight}px`,
  };
}

/** Requests a new place for one node, unless the graph is locked. */
function placeNode(id: string, point: NodeEditorPoint): void {
  if (control.isInactive) return;
  emit('update:nodes', NodeGraphExtensions.place(props.nodes, id, point));
}

/** Moves a node by a distance. */
function moveNode(node: NodeEditorNode | undefined, distance: NodeEditorPoint): void {
  if (node) placeNode(node.id, { x: node.x + distance.x, y: node.y + distance.y });
}

function onNodeKeydown(event: KeyboardEvent, node: NodeEditorNode): void {
  if (
    control.isInactive ||
    event.defaultPrevented ||
    KeyExtensions.isComposing(event) ||
    event.target !== event.currentTarget
  )
    return;
  const distance = ArrowMoves[event.key];
  if (!distance) return;
  event.preventDefault();
  moveNode(node, distance);
}

/** Checks for a press that starts a drag: the primary button, outside the controls, no second finger. */
function isDragStart(event: PointerEvent): boolean {
  if (event.button !== 0 || (event.target as HTMLElement).closest(InteractiveSelector)) return false;
  return drag === null || drag.pointerId === event.pointerId;
}

/** Starts a drag on the pressed element, which keeps the pointer until it lifts. */
function startDrag(event: PointerEvent, target: DragTarget): void {
  drag = { ...target, pointerId: event.pointerId, start: { x: event.clientX, y: event.clientY } };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}

/** Pans from a press on the canvas; a press on a locked node lands here too. */
function onCanvasPointerDown(event: PointerEvent): void {
  if (isDragStart(event)) startDrag(event, { kind: 'pan', origin: viewport.value });
}

function onNodePointerDown(event: PointerEvent, node: NodeEditorNode): void {
  if (control.isInactive || !isDragStart(event)) return;
  event.stopPropagation();
  startDrag(event, { kind: 'node', nodeId: node.id, origin: node });
}

function onPointerMove(event: PointerEvent): void {
  if (drag?.pointerId !== event.pointerId) return;
  const distance = { x: event.clientX - drag.start.x, y: event.clientY - drag.start.y };
  if (drag.kind === 'pan') {
    viewport.value = { ...viewport.value, x: drag.origin.x + distance.x, y: drag.origin.y + distance.y };
    return;
  }
  const { zoom } = viewport.value;
  placeNode(drag.nodeId, { x: drag.origin.x + distance.x / zoom, y: drag.origin.y + distance.y / zoom });
}

/** Ends the drag of the pointer that lifts; the browser releases its capture. */
function onPointerUp(event: PointerEvent): void {
  if (drag?.pointerId === event.pointerId) drag = null;
}

/** Zooms around the cursor. */
function onWheel(event: WheelEvent): void {
  const rect = el.value?.getBoundingClientRect();
  // A sideways scroll has no distance of its own to zoom by.
  if (!rect || event.deltaY === 0) return;
  event.preventDefault();
  const factor = event.deltaY < 0 ? WheelZoomFactor : 1 / WheelZoomFactor;
  const cursor = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  viewport.value = NodeGraphExtensions.zoom(viewport.value, factor, zoomBounds.value, cursor);
}

function zoomBy(factor: number): void {
  viewport.value = NodeGraphExtensions.zoom(viewport.value, factor, zoomBounds.value);
}

function fitView(): void {
  const rect = el.value?.getBoundingClientRect();
  if (rect) viewport.value = NodeGraphExtensions.fit(props.nodes, box.value, rect, zoomBounds.value);
}

/** Reports a pressed edge, unless the editor is disabled. */
function pressEdge(edge: NodeEditorEdge): void {
  if (!control.isDisabled) emit('edge-click', edge);
}

function onEdgeKeydown(event: KeyboardEvent, edge: NodeEditorEdge): void {
  if (!KeyExtensions.isActivation(event)) return;
  event.preventDefault();
  pressEdge(edge);
}

/* A template `@wheel` is passive, and a passive listener cannot stop the page from scrolling. */
onMounted(() => el.value?.addEventListener('wheel', onWheel, { passive: false }));
onBeforeUnmount(() => el.value?.removeEventListener('wheel', onWheel));

/** The rendered root. */
defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    v-bind="control.groupAttrs"
    :class="classes"
    @pointerdown="onCanvasPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @lostpointercapture="onPointerUp"
  >
    <!-- Pan and zoom layer -->
    <div class="absolute inset-0 origin-top-left" :style="transformStyle">
      <svg class="pointer-events-none absolute h-full w-full overflow-visible">
        <g
          v-for="{ edge, shape } in drawnEdges"
          :key="edge.id"
          :class="cn('pointer-events-auto', !control.isDisabled && 'cursor-pointer')"
          role="button"
          :tabindex="control.isDisabled ? -1 : 0"
          :aria-disabled="control.isDisabled || undefined"
          :aria-label="String(edge.label ?? edge.id)"
          @keydown="onEdgeKeydown($event, edge)"
          @click="pressEdge(edge)"
        >
          <path
            :d="shape.path"
            fill="none"
            stroke="currentColor"
            :stroke-width="strokeWidth"
            class="text-border-strong hover:text-primary active:text-primary"
          />
          <text
            v-if="edge.label"
            :x="shape.label.x"
            :y="shape.label.y"
            text-anchor="middle"
            class="fill-muted-foreground text-[10px]"
            :style="edgeLabelStyle"
          >
            {{ edge.label }}
          </text>
        </g>
      </svg>
      <div
        v-for="node in props.nodes"
        :key="node.id"
        data-node="true"
        role="group"
        :tabindex="control.isDisabled ? -1 : 0"
        :aria-label="nodeName(node)"
        :style="nodeStyle(node)"
        :class="cn('absolute', !control.isInactive && 'cursor-grab active:cursor-grabbing')"
        @focus="selectedNodeId = node.id"
        @keydown="onNodeKeydown($event, node)"
        @pointerdown="onNodePointerDown($event, node)"
      >
        <slot name="node" :node="node">
          <div :class="NodeBoxClass">{{ nodeName(node) }}</div>
        </slot>
      </div>
    </div>
    <div v-if="props.nodes.length" :class="MoveControlsClass" @pointerdown.stop>
      <select
        :class="cn('pointer-coarse:text-base', MoveControlClass)"
        :aria-label="labels.selectNode"
        :value="selectedNode?.id"
        :disabled="control.isInactive"
        @change="selectedNodeId = ($event.target as HTMLSelectElement).value"
      >
        <option v-for="node in props.nodes" :key="node.id" :value="node.id">{{ nodeName(node) }}</option>
      </select>
      <!-- The arrows point the way a node moves, so left stays left of right on every page. -->
      <div dir="ltr" class="flex items-center gap-1">
        <button
          v-for="{ label, glyph, move } in MoveControls"
          :key="label"
          :type="ButtonType.Button"
          :aria-label="labels[label]"
          :disabled="control.isInactive"
          :class="MoveControlClass"
          @click="moveNode(selectedNode, move)"
        >
          {{ glyph }}
        </button>
      </div>
    </div>
    <div :class="ViewControlsClass">
      <button
        :type="ButtonType.Button"
        :aria-label="labels.zoomIn"
        :class="ViewControlClass"
        @click="zoomBy(ButtonZoomFactor)"
      >
        <Icon :icon="Plus" :size="14" />
      </button>
      <button
        :type="ButtonType.Button"
        :aria-label="labels.zoomOut"
        :class="ViewControlClass"
        @click="zoomBy(1 / ButtonZoomFactor)"
      >
        <Icon :icon="Minus" :size="14" />
      </button>
      <button :type="ButtonType.Button" :aria-label="labels.fit" :class="ViewControlClass" @click="fitView">
        <Icon :icon="Maximize" :size="12" />
      </button>
    </div>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
  </div>
</template>
