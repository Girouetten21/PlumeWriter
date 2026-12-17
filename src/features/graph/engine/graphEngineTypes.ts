import { Entity, Relationship, StickyNote, GraphNode } from '../../../types';

export interface CanvasViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface Rect2D {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GraphNodeItem {
  id: string;
  type: 'entity' | 'sticky';
  x: number;
  y: number;
  width: number;
  height: number;
  entityId?: string;
  entity?: Entity;
  noteId?: string;
  note?: StickyNote;
}

export interface GraphEdgeItem {
  id: string;
  sourceId: string;
  targetId: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationship: Relationship;
  label: string;
  reverseLabel?: string;
  category: 'Ally' | 'Enemy' | 'Rival' | 'Mentor' | 'Family' | 'Romantic' | string;
  actState?: string;
  color: string;
}

export type AutoLayoutType = 'force' | 'circular' | 'hierarchy' | 'grid';

export interface DragState {
  isDragging: boolean;
  nodeIds: string[];
  initialNodePositions: Record<string, Point2D>;
  startPointer: Point2D;
}

export interface PanState {
  isPanning: boolean;
  startPointer: Point2D;
  initialViewport: CanvasViewport;
}

export interface MarqueeSelectionState {
  isActive: boolean;
  startCanvasPoint: Point2D;
  currentCanvasPoint: Point2D;
}

export interface ConnectionDraftState {
  isConnecting: boolean;
  sourceEntityId: string;
  sourceNodeId: string;
  currentCanvasPoint: Point2D;
}

export interface ContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  canvasX: number;
  canvasY: number;
  targetNodeId?: string;
}
