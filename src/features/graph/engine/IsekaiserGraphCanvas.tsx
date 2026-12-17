import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Entity, Relationship, StickyNote, GraphNode, ViewType, Act } from '../../../types';
import {
  CanvasViewport, Point2D, Rect2D, GraphNodeItem, GraphEdgeItem,
  DragState, PanState, MarqueeSelectionState, ConnectionDraftState, ContextMenuState, AutoLayoutType
} from './graphEngineTypes';
import { screenToCanvas, canvasToScreen, calculateFitView } from './graphMath';
import {
  applyForceLayout, applyCircularLayout, applyHierarchicalLayout, applyGridLayout
} from './graphLayoutAlgorithms';
import { CustomEntityCard } from './CustomEntityCard';
import { CustomStickyCard } from './CustomStickyCard';
import { CustomGraphEdge } from './CustomGraphEdge';
import { GraphToolbar } from './GraphToolbar';
import { GraphMinimap } from './GraphMinimap';
import { GraphContextMenu } from './GraphContextMenu';
import { RelationshipEditorModal } from './RelationshipEditorModal';

interface IsekaiserGraphCanvasProps {
  entities: Entity[];
  relationships: Relationship[];
  nodes: GraphNode[];
  stickyNotes: StickyNote[];
  acts?: Act[];
  onUpdateNodes: (nodes: GraphNode[]) => void;
  onUpdateStickyNotes: (notes: StickyNote[]) => void;
  onSelectEntityForCodex: (entity: Entity) => void;
  onSelectView?: (view: ViewType) => void;
  onOpenCreateEntityModal?: () => void;
  onCreateRelationship?: (rel: Relationship) => Promise<void> | void;
  onUpdateRelationship?: (rel: Relationship) => Promise<void> | void;
  onDeleteRelationship?: (relId: string) => Promise<void> | void;
}

export const IsekaiserGraphCanvas: React.FC<IsekaiserGraphCanvasProps> = ({
  entities,
  relationships,
  nodes,
  stickyNotes,
  acts = [],
  onUpdateNodes,
  onUpdateStickyNotes,
  onSelectEntityForCodex,
  onOpenCreateEntityModal,
  onCreateRelationship,
  onUpdateRelationship,
  onDeleteRelationship,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Viewport State (Pan & Zoom)
  const [viewport, setViewport] = useState<CanvasViewport>({ x: 0, y: 0, zoom: 1 });
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAct, setFilterAct] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  // Selection & UI States
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [isMinimapOpen, setIsMinimapOpen] = useState(true);

  // Modal State for Editing / Creating Relationships
  const [editingRelationship, setEditingRelationship] = useState<Relationship | null>(null);
  const [isRelModalOpen, setIsRelModalOpen] = useState(false);

  // Interaction States
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [liveDrag, setLiveDrag] = useState<{ nodeIds: string[]; dx: number; dy: number } | null>(null);
  const rafDragIdRef = useRef<number | null>(null);
  const pendingDragRef = useRef<{ nodeIds: string[]; dx: number; dy: number } | null>(null);

  const [panState, setPanState] = useState<PanState | null>(null);
  const [marqueeState, setMarqueeState] = useState<MarqueeSelectionState | null>(null);
  const [connectionDraft, setConnectionDraft] = useState<ConnectionDraftState | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    canvasX: 0,
    canvasY: 0,
  });

  // Cleanup pending RAF on unmount
  useEffect(() => {
    return () => {
      if (rafDragIdRef.current) {
        cancelAnimationFrame(rafDragIdRef.current);
      }
    };
  }, []);

  // Track container dimensions with ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // ---------------------------------------------------------------------------
  // COMBINED GRAPH NODES MODEL (Real-time live position calculation during drag)
  // ---------------------------------------------------------------------------
  const canvasNodes: GraphNodeItem[] = useMemo(() => {
    const items: GraphNodeItem[] = [];

    // 1. Entity Nodes
    entities.forEach((entity, idx) => {
      const graphNode = nodes.find((n) => n.entityId === entity.id);
      let posX = graphNode ? graphNode.x : (idx % 4) * 280 - 300;
      let posY = graphNode ? graphNode.y : Math.floor(idx / 4) * 180 - 150;
      const nodeId = `entity-${entity.id}`;

      if (liveDrag && liveDrag.nodeIds.includes(nodeId) && dragState?.initialNodePositions[nodeId]) {
        posX = dragState.initialNodePositions[nodeId].x + liveDrag.dx;
        posY = dragState.initialNodePositions[nodeId].y + liveDrag.dy;
      }

      items.push({
        id: nodeId,
        type: 'entity',
        x: posX,
        y: posY,
        width: 240,
        height: 140,
        entityId: entity.id,
        entity,
      });
    });

    // 2. Sticky Note Nodes
    stickyNotes.forEach((note, idx) => {
      let posX = note.x !== undefined ? note.x : idx * 270 + 100;
      let posY = note.y !== undefined ? note.y : 200;
      const nodeId = `sticky-${note.id}`;

      if (liveDrag && liveDrag.nodeIds.includes(nodeId) && dragState?.initialNodePositions[nodeId]) {
        posX = dragState.initialNodePositions[nodeId].x + liveDrag.dx;
        posY = dragState.initialNodePositions[nodeId].y + liveDrag.dy;
      }

      items.push({
        id: nodeId,
        type: 'sticky',
        x: posX,
        y: posY,
        width: 240,
        height: 150,
        noteId: note.id,
        note,
      });
    });

    return items;
  }, [entities, nodes, stickyNotes, liveDrag, dragState]);

  // ---------------------------------------------------------------------------
  // GRAPH EDGES MODEL
  // ---------------------------------------------------------------------------
  const canvasEdges: GraphEdgeItem[] = useMemo(() => {
    const edges: GraphEdgeItem[] = [];

    relationships.forEach((rel) => {
      const sourceNode = canvasNodes.find((n) => n.entityId === rel.sourceEntityId);
      const targetNode = canvasNodes.find((n) => n.entityId === rel.targetEntityId);

      if (sourceNode && targetNode) {
        edges.push({
          id: rel.id,
          sourceId: rel.sourceEntityId,
          targetId: rel.targetEntityId,
          sourceNodeId: sourceNode.id,
          targetNodeId: targetNode.id,
          relationship: rel,
          label: rel.label || rel.category || 'Relación',
          reverseLabel: rel.reverseLabel,
          category: rel.category,
          actState: rel.actState,
          color: rel.category === 'Enemy' ? '#C85151' : '#4D8055',
        });
      }
    });

    return edges;
  }, [relationships, canvasNodes]);

  // ---------------------------------------------------------------------------
  // FILTERING LOGIC
  // ---------------------------------------------------------------------------
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    filterAct !== 'all' ||
    filterType !== 'all' ||
    filterCategory !== 'all';

  const visibleNodes = useMemo(() => {
    return canvasNodes.filter((n) => {
      if (n.type === 'entity' && n.entity) {
        if (filterType !== 'all' && n.entity.type !== filterType) return false;
      }
      return true;
    });
  }, [canvasNodes, filterType]);

  const visibleEdges = useMemo(() => {
    return canvasEdges.filter((e) => {
      if (filterCategory !== 'all' && e.category !== filterCategory) return false;
      if (filterAct !== 'all') {
        const actObj = acts.find((a) => a.id === filterAct);
        const matchesActId = e.actState === filterAct;
        const matchesActTitle = actObj && e.actState === actObj.title;
        const isGlobal = !e.actState || e.actState === 'All';
        if (!matchesActId && !matchesActTitle && !isGlobal) {
          return false;
        }
      }
      return true;
    });
  }, [canvasEdges, filterCategory, filterAct, acts]);

  const highlightedNodeIds = useMemo(() => {
    if (!searchQuery.trim()) return new Set<string>();
    const q = searchQuery.toLowerCase().trim();
    const set = new Set<string>();

    canvasNodes.forEach((n) => {
      if (n.type === 'entity' && n.entity) {
        if (
          n.entity.name.toLowerCase().includes(q) ||
          (n.entity.role && n.entity.role.toLowerCase().includes(q)) ||
          (n.entity.tags && n.entity.tags.some((t) => t.toLowerCase().includes(q)))
        ) {
          set.add(n.id);
        }
      } else if (n.type === 'sticky' && n.note) {
        if (n.note.content.toLowerCase().includes(q)) {
          set.add(n.id);
        }
      }
    });

    return set;
  }, [canvasNodes, searchQuery]);

  // Center / Fit View initially or on demand
  const handleFitView = useCallback(() => {
    if (containerSize.width > 0 && containerSize.height > 0) {
      const newViewport = calculateFitView(canvasNodes, containerSize.width, containerSize.height);
      setViewport(newViewport);
    }
  }, [canvasNodes, containerSize]);

  // Initial fit view once nodes and container are ready
  const hasInitiallyFittedRef = useRef(false);
  useEffect(() => {
    if (!hasInitiallyFittedRef.current && containerSize.width > 0 && canvasNodes.length > 0) {
      hasInitiallyFittedRef.current = true;
      handleFitView();
    }
  }, [containerSize, canvasNodes.length, handleFitView]);

  // ---------------------------------------------------------------------------
  // AUTO-LAYOUT DISPATCHER
  // ---------------------------------------------------------------------------
  const handleApplyLayout = (type: AutoLayoutType) => {
    let newPositions: Record<string, Point2D> = {};

    if (type === 'force') {
      newPositions = applyForceLayout(canvasNodes, canvasEdges);
    } else if (type === 'circular') {
      newPositions = applyCircularLayout(canvasNodes);
    } else if (type === 'hierarchy') {
      newPositions = applyHierarchicalLayout(canvasNodes, canvasEdges);
    } else {
      newPositions = applyGridLayout(canvasNodes);
    }

    // Update Entity Nodes positions in state and IndexedDB
    const updatedGraphNodes = nodes.map((n) => {
      const nodeId = `entity-${n.entityId}`;
      if (newPositions[nodeId]) {
        return {
          ...n,
          x: newPositions[nodeId].x,
          y: newPositions[nodeId].y,
        };
      }
      return n;
    });

    // Also include entities that had no node record yet
    entities.forEach((ent) => {
      const exists = updatedGraphNodes.some((n) => n.entityId === ent.id);
      const nodeId = `entity-${ent.id}`;
      if (!exists && newPositions[nodeId]) {
        updatedGraphNodes.push({
          id: `node-${ent.id}`,
          entityId: ent.id,
          x: newPositions[nodeId].x,
          y: newPositions[nodeId].y,
        });
      }
    });

    // Update Sticky notes positions
    const updatedStickyNotes = stickyNotes.map((sn) => {
      const nodeId = `sticky-${sn.id}`;
      if (newPositions[nodeId]) {
        return {
          ...sn,
          x: newPositions[nodeId].x,
          y: newPositions[nodeId].y,
        };
      }
      return sn;
    });

    onUpdateNodes(updatedGraphNodes);
    onUpdateStickyNotes(updatedStickyNotes);

    setTimeout(() => {
      handleFitView();
    }, 50);
  };

  // ---------------------------------------------------------------------------
  // ZOOM WHEEL HANDLER (Centered on cursor)
  // ---------------------------------------------------------------------------
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const cursorScreen = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
    const newZoom = Math.max(0.2, Math.min(viewport.zoom * zoomFactor, 2.5));

    // Keep cursor point invariant in canvas coordinates
    const mouseCanvasX = (cursorScreen.x - viewport.x) / viewport.zoom;
    const mouseCanvasY = (cursorScreen.y - viewport.y) / viewport.zoom;

    const newX = cursorScreen.x - mouseCanvasX * newZoom;
    const newY = cursorScreen.y - mouseCanvasY * newZoom;

    setViewport({ x: newX, y: newY, zoom: newZoom });
  };

  // ---------------------------------------------------------------------------
  // POINTER INTERACTIONS (Pan, Drag Nodes, Connection Draft, Marquee)
  // ---------------------------------------------------------------------------
  const handlePointerDown = (e: React.PointerEvent) => {
    if (contextMenu.isOpen) {
      setContextMenu((prev) => ({ ...prev, isOpen: false }));
    }

    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenPoint = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const canvasPoint = screenToCanvas(screenPoint, viewport);

    // Middle click or Left click on background = Pan
    if (
      e.button === 1 ||
      (e.button === 0 &&
        (e.target === containerRef.current || (e.target as HTMLElement).tagName === 'svg' || (e.target as HTMLElement).id === 'graph-grid-bg'))
    ) {
      if (e.shiftKey) {
        // Start Marquee Selection
        setMarqueeState({
          isActive: true,
          startCanvasPoint: canvasPoint,
          currentCanvasPoint: canvasPoint,
        });
      } else {
        // Start Canvas Pan
        setPanState({
          isPanning: true,
          startPointer: { x: e.clientX, y: e.clientY },
          initialViewport: { ...viewport },
        });
        setSelectedNodeIds([]);
        setSelectedEdgeId(null);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    // 1. Panning Canvas (No getBoundingClientRect needed)
    if (panState?.isPanning) {
      const dx = e.clientX - panState.startPointer.x;
      const dy = e.clientY - panState.startPointer.y;
      setViewport({
        x: panState.initialViewport.x + dx,
        y: panState.initialViewport.y + dy,
        zoom: panState.initialViewport.zoom,
      });
      return;
    }

    // 2. Dragging Nodes (Real-time live position updates synchronized to RAF)
    if (dragState?.isDragging) {
      const dx = (e.clientX - dragState.startPointer.x) / viewport.zoom;
      const dy = (e.clientY - dragState.startPointer.y) / viewport.zoom;
      pendingDragRef.current = { nodeIds: dragState.nodeIds, dx, dy };

      if (!rafDragIdRef.current) {
        rafDragIdRef.current = requestAnimationFrame(() => {
          if (pendingDragRef.current) {
            setLiveDrag(pendingDragRef.current);
          }
          rafDragIdRef.current = null;
        });
      }
      return;
    }

    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenPoint = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const canvasPoint = screenToCanvas(screenPoint, viewport);

    // 3. Drawing Relationship Draft Line
    if (connectionDraft?.isConnecting) {
      setConnectionDraft((prev) => (prev ? { ...prev, currentCanvasPoint: canvasPoint } : null));
      return;
    }

    // 4. Marquee Selection
    if (marqueeState?.isActive) {
      setMarqueeState((prev) => (prev ? { ...prev, currentCanvasPoint: canvasPoint } : null));

      // Check intersecting nodes
      const minX = Math.min(marqueeState.startCanvasPoint.x, canvasPoint.x);
      const maxX = Math.max(marqueeState.startCanvasPoint.x, canvasPoint.x);
      const minY = Math.min(marqueeState.startCanvasPoint.y, canvasPoint.y);
      const maxY = Math.max(marqueeState.startCanvasPoint.y, canvasPoint.y);

      const selected = canvasNodes
        .filter((n) => n.x + n.width >= minX && n.x <= maxX && n.y + n.height >= minY && n.y <= maxY)
        .map((n) => n.id);

      setSelectedNodeIds(selected);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (rafDragIdRef.current) {
      cancelAnimationFrame(rafDragIdRef.current);
      rafDragIdRef.current = null;
    }

    // End Pan
    if (panState) {
      setPanState(null);
    }

    // End Node Drag -> Persist final positions to Store / IndexedDB
    const activeDrag = pendingDragRef.current || liveDrag;
    if (dragState && activeDrag) {
      const dx = activeDrag.dx;
      const dy = activeDrag.dy;

      const updatedGraphNodes = [...nodes];
      const updatedStickyNotes = [...stickyNotes];

      dragState.nodeIds.forEach((nodeId) => {
        const initial = dragState.initialNodePositions[nodeId];
        if (!initial) return;
        const finalX = initial.x + dx;
        const finalY = initial.y + dy;

        if (nodeId.startsWith('entity-')) {
          const entityId = nodeId.replace('entity-', '');
          const existingIdx = updatedGraphNodes.findIndex((n) => n.entityId === entityId);
          if (existingIdx >= 0) {
            updatedGraphNodes[existingIdx] = {
              ...updatedGraphNodes[existingIdx],
              x: finalX,
              y: finalY,
            };
          } else {
            updatedGraphNodes.push({
              id: `node-${entityId}`,
              entityId,
              x: finalX,
              y: finalY,
            });
          }
        } else if (nodeId.startsWith('sticky-')) {
          const noteId = nodeId.replace('sticky-', '');
          const existingIdx = updatedStickyNotes.findIndex((sn) => sn.id === noteId);
          if (existingIdx >= 0) {
            updatedStickyNotes[existingIdx] = {
              ...updatedStickyNotes[existingIdx],
              x: finalX,
              y: finalY,
            };
          }
        }
      });

      onUpdateNodes(updatedGraphNodes);
      onUpdateStickyNotes(updatedStickyNotes);

      pendingDragRef.current = null;
      setLiveDrag(null);
      setDragState(null);
    } else if (dragState) {
      pendingDragRef.current = null;
      setDragState(null);
      setLiveDrag(null);
    }

    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenPoint = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const canvasPoint = screenToCanvas(screenPoint, viewport);

    // End Marquee
    if (marqueeState) {
      setMarqueeState(null);
    }

    // End Connection Draft -> Check if released over an entity node
    if (connectionDraft) {
      const targetNode = canvasNodes.find(
        (n) =>
          n.type === 'entity' &&
          n.entityId &&
          n.entityId !== connectionDraft.sourceEntityId &&
          canvasPoint.x >= n.x &&
          canvasPoint.x <= n.x + n.width &&
          canvasPoint.y >= n.y &&
          canvasPoint.y <= n.y + n.height
      );

      if (targetNode && targetNode.entityId) {
        handleCompleteConnection(targetNode.entityId);
      }
      setConnectionDraft(null);
    }
  };

  // ---------------------------------------------------------------------------
  // NODE DRAG INITIATION
  // ---------------------------------------------------------------------------
  const handleNodeMouseDown = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.button !== 0) return; // Only left click

    const isAlreadySelected = selectedNodeIds.includes(nodeId);
    const newSelected = e.shiftKey
      ? isAlreadySelected
        ? selectedNodeIds.filter((id) => id !== nodeId)
        : [...selectedNodeIds, nodeId]
      : isAlreadySelected
      ? selectedNodeIds
      : [nodeId];

    setSelectedNodeIds(newSelected);

    const initialPositions: Record<string, Point2D> = {};
    newSelected.forEach((id) => {
      const node = canvasNodes.find((n) => n.id === id);
      if (node) {
        initialPositions[id] = { x: node.x, y: node.y };
      }
    });

    setDragState({
      isDragging: true,
      nodeIds: newSelected,
      initialNodePositions: initialPositions,
      startPointer: { x: e.clientX, y: e.clientY },
    });
    setLiveDrag(null);
  };

  // ---------------------------------------------------------------------------
  // CONNECTION DRAFT START & FINISH
  // ---------------------------------------------------------------------------
  const handleStartConnection = (sourceEntityId: string, e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenPoint = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const canvasPoint = screenToCanvas(screenPoint, viewport);

    setConnectionDraft({
      isConnecting: true,
      sourceEntityId,
      sourceNodeId: `entity-${sourceEntityId}`,
      currentCanvasPoint: canvasPoint,
    });
  };

  const handleCompleteConnection = (targetEntityId: string) => {
    if (!connectionDraft || connectionDraft.sourceEntityId === targetEntityId) return;

    // Open Relationship editor modal to configure and create relationship
    const newRel: Relationship = {
      id: `rel-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sourceEntityId: connectionDraft.sourceEntityId,
      targetEntityId: targetEntityId,
      category: 'Ally',
      label: 'Aliado',
      reverseLabel: 'Aliado',
      actState: 'All',
    };

    setEditingRelationship(newRel);
    setIsRelModalOpen(true);
    setConnectionDraft(null);
  };

  // ---------------------------------------------------------------------------
  // CONTEXT MENU (Right Click)
  // ---------------------------------------------------------------------------
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const screenPoint = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const canvasPoint = screenToCanvas(screenPoint, viewport);

    // Check if clicked on a node
    const targetNode = canvasNodes.find(
      (n) =>
        canvasPoint.x >= n.x &&
        canvasPoint.x <= n.x + n.width &&
        canvasPoint.y >= n.y &&
        canvasPoint.y <= n.y + n.height
    );

    setContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      canvasX: canvasPoint.x,
      canvasY: canvasPoint.y,
      targetNodeId: targetNode?.id,
    });
  };

  // ---------------------------------------------------------------------------
  // ADD STICKY NOTE
  // ---------------------------------------------------------------------------
  const handleAddStickyNote = (x?: number, y?: number) => {
    const posX = x !== undefined ? x : -viewport.x / viewport.zoom + 140;
    const posY = y !== undefined ? y : -viewport.y / viewport.zoom + 140;

    const newNote: StickyNote = {
      id: `sticky-${Date.now()}`,
      content: '',
      color: 'yellow',
      x: posX,
      y: posY,
    };

    onUpdateStickyNotes([...stickyNotes, newNote]);
  };

  // ---------------------------------------------------------------------------
  // EXPORT GRAPH (SVG Download)
  // ---------------------------------------------------------------------------
  const handleExportGraph = () => {
    const svgElem = containerRef.current?.querySelector('svg.graph-svg-layer');
    if (!svgElem) return;

    const svgData = new XMLSerializer().serializeToString(svgElem);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PlumeWriter_World_Graph_${Date.now()}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onContextMenu={handleContextMenu}
      className="w-full h-full relative overflow-hidden bg-[#F7F4EE] select-none cursor-grab active:cursor-grabbing font-sans"
    >
      {/* Top Floating Toolbar */}
      <GraphToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterAct={filterAct}
        onFilterActChange={setFilterAct}
        filterType={filterType}
        onFilterTypeChange={setFilterType}
        filterCategory={filterCategory}
        onFilterCategoryChange={setFilterCategory}
        zoomLevel={viewport.zoom}
        onZoomIn={() => setViewport((v) => ({ ...v, zoom: Math.min(v.zoom * 1.2, 2.5) }))}
        onZoomOut={() => setViewport((v) => ({ ...v, zoom: Math.max(v.zoom * 0.8, 0.2) }))}
        onResetZoom={() => setViewport((v) => ({ ...v, zoom: 1 }))}
        onFitView={handleFitView}
        onApplyLayout={handleApplyLayout}
        isMinimapOpen={isMinimapOpen}
        onToggleMinimap={() => setIsMinimapOpen(!isMinimapOpen)}
        onAddEntity={() => onOpenCreateEntityModal?.()}
        onAddStickyNote={() => handleAddStickyNote()}
        onExport={handleExportGraph}
        hasActiveFilters={hasActiveFilters}
        acts={acts}
        onClearFilters={() => {
          setSearchQuery('');
          setFilterAct('all');
          setFilterType('all');
          setFilterCategory('all');
        }}
      />

      {/* SVG Canvas Layer (Connections, Background Dots, Markers) */}
      <svg
        className="graph-svg-layer absolute inset-0 w-full h-full pointer-events-none"
        style={{
          width: '100%',
          height: '100%',
        }}
      >
        <defs>
          {/* Background Grid Pattern */}
          <pattern
            id="graph-grid-dots"
            x={viewport.x % (24 * viewport.zoom)}
            y={viewport.y % (24 * viewport.zoom)}
            width={24 * viewport.zoom}
            height={24 * viewport.zoom}
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx={2 * viewport.zoom}
              cy={2 * viewport.zoom}
              r={1 * viewport.zoom}
              fill="#DCD5C5"
            />
          </pattern>

          {/* Arrow Markers for each category */}
          {['Ally', 'Enemy', 'Rival', 'Mentor', 'Romantic', 'Family', 'Other'].map((cat) => (
            <marker
              key={cat}
              id={`arrow-${cat}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path
                d="M 0 1.5 L 8 5 L 0 8.5 z"
                fill={
                  cat === 'Enemy'
                    ? '#C85151'
                    : cat === 'Ally'
                    ? '#4D8055'
                    : cat === 'Rival'
                    ? '#D97724'
                    : cat === 'Mentor'
                    ? '#7F52A3'
                    : cat === 'Romantic'
                    ? '#D14B7A'
                    : cat === 'Family'
                    ? '#3A70B2'
                    : '#8C7E72'
                }
              />
            </marker>
          ))}
        </defs>

        {/* 1. Dot Grid Background */}
        <rect id="graph-grid-bg" width="100%" height="100%" fill="url(#graph-grid-dots)" />

        {/* 2. Scaled / Panned Layer for SVG Edges */}
        <g transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.zoom})`}>
          {visibleEdges.map((edge) => {
            const sourceNode = canvasNodes.find((n) => n.id === edge.sourceNodeId);
            const targetNode = canvasNodes.find((n) => n.id === edge.targetNodeId);
            if (!sourceNode || !targetNode) return null;

            const sourceRect: Rect2D = {
              x: sourceNode.x,
              y: sourceNode.y,
              width: sourceNode.width,
              height: sourceNode.height,
            };
            const targetRect: Rect2D = {
              x: targetNode.x,
              y: targetNode.y,
              width: targetNode.width,
              height: targetNode.height,
            };

            return (
              <CustomGraphEdge
                key={edge.id}
                edge={edge}
                sourceRect={sourceRect}
                targetRect={targetRect}
                isSelected={selectedEdgeId === edge.id}
                onSelectEdge={setSelectedEdgeId}
                onClickEdge={(rel) => {
                  setEditingRelationship(rel);
                  setIsRelModalOpen(true);
                }}
                onDeleteEdge={(edgeId) => {
                  onDeleteRelationship?.(edgeId);
                }}
              />
            );
          })}

          {/* Connection Draft SVG Line while dragging from a handle */}
          {connectionDraft && (
            <path
              d={`M ${
                (canvasNodes.find((n) => n.id === connectionDraft.sourceNodeId)?.x ?? 0) + 120
              } ${
                (canvasNodes.find((n) => n.id === connectionDraft.sourceNodeId)?.y ?? 0) + 70
              } L ${connectionDraft.currentCanvasPoint.x} ${connectionDraft.currentCanvasPoint.y}`}
              fill="none"
              stroke="#C86D51"
              strokeWidth={3}
              strokeDasharray="6 4"
            />
          )}
        </g>
      </svg>

      {/* HTML Nodes Container (Transformed via CSS Matrix) */}
      <div
        style={{
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
          transformOrigin: '0 0',
        }}
        className="absolute inset-0 pointer-events-none"
      >
        {visibleNodes.map((node) => {
          const isSelected = selectedNodeIds.includes(node.id);
          const isHighlighted = highlightedNodeIds.has(node.id);

          return (
            <div
              key={node.id}
              style={{
                position: 'absolute',
                left: `${node.x}px`,
                top: `${node.y}px`,
                width: `${node.width}px`,
              }}
              onMouseDown={(e) => handleNodeMouseDown(node.id, e)}
              className="pointer-events-auto cursor-grab active:cursor-grabbing"
            >
              {node.type === 'entity' && node.entity ? (
                <CustomEntityCard
                  entity={node.entity}
                  isSelected={isSelected}
                  isHighlighted={isHighlighted}
                  onOpenCodex={() => onSelectEntityForCodex(node.entity!)}
                  onStartConnection={handleStartConnection}
                />
              ) : node.type === 'sticky' && node.note ? (
                <CustomStickyCard
                  note={node.note}
                  isSelected={isSelected}
                  onUpdateNote={(updated) => {
                    const next = stickyNotes.map((sn) => (sn.id === updated.id ? updated : sn));
                    onUpdateStickyNotes(next);
                  }}
                  onDeleteNote={(noteId) => {
                    const next = stickyNotes.filter((sn) => sn.id !== noteId);
                    onUpdateStickyNotes(next);
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Marquee Drag Selection Box */}
      {marqueeState?.isActive && (
        <div
          style={{
            position: 'absolute',
            left: `${Math.min(
              canvasToScreen(marqueeState.startCanvasPoint, viewport).x,
              canvasToScreen(marqueeState.currentCanvasPoint, viewport).x
            )}px`,
            top: `${Math.min(
              canvasToScreen(marqueeState.startCanvasPoint, viewport).y,
              canvasToScreen(marqueeState.currentCanvasPoint, viewport).y
            )}px`,
            width: `${Math.abs(
              canvasToScreen(marqueeState.currentCanvasPoint, viewport).x -
                canvasToScreen(marqueeState.startCanvasPoint, viewport).x
            )}px`,
            height: `${Math.abs(
              canvasToScreen(marqueeState.currentCanvasPoint, viewport).y -
                canvasToScreen(marqueeState.startCanvasPoint, viewport).y
            )}px`,
          }}
          className="border-2 border-[#C86D51] bg-[#C86D51]/10 rounded-lg pointer-events-none z-30"
        />
      )}

      {/* Minimap (Bottom Right) */}
      {isMinimapOpen && (
        <div className="absolute bottom-6 right-6 z-20 pointer-events-auto">
          <GraphMinimap
            nodes={canvasNodes}
            viewport={viewport}
            containerWidth={containerSize.width}
            containerHeight={containerSize.height}
            onNavigate={(cx, cy) => {
              const newX = containerSize.width / 2 - cx * viewport.zoom;
              const newY = containerSize.height / 2 - cy * viewport.zoom;
              setViewport((v) => ({ ...v, x: newX, y: newY }));
            }}
          />
        </div>
      )}

      {/* Right Click Context Menu */}
      <GraphContextMenu
        state={contextMenu}
        onClose={() => setContextMenu((prev) => ({ ...prev, isOpen: false }))}
        onAddEntity={() => onOpenCreateEntityModal?.()}
        onAddSticky={(cx, cy) => handleAddStickyNote(cx, cy)}
        onFitView={handleFitView}
        onAutoLayout={() => handleApplyLayout('force')}
        onOpenCodex={(nodeId) => {
          const entityId = nodeId.replace('entity-', '');
          const entity = entities.find((e) => e.id === entityId);
          if (entity) onSelectEntityForCodex(entity);
        }}
      />

      {/* Interactive Relationship Editor Modal (Triggered on Edge click or Connection Creation) */}
      <RelationshipEditorModal
        isOpen={isRelModalOpen}
        relationship={editingRelationship}
        entities={entities}
        acts={acts}
        onClose={() => {
          setIsRelModalOpen(false);
          setEditingRelationship(null);
        }}
        onSave={(rel) => {
          const exists = relationships.some((r) => r.id === rel.id);
          if (exists && onUpdateRelationship) {
            onUpdateRelationship(rel);
          } else if (onCreateRelationship) {
            onCreateRelationship(rel);
          }
        }}
        onDelete={(relId) => {
          onDeleteRelationship?.(relId);
        }}
      />
    </div>
  );
};
