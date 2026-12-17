import React from 'react';
import { Entity, Relationship, StickyNote, GraphNode, ViewType } from '../../types';
import { IsekaiserGraphCanvas } from './engine/IsekaiserGraphCanvas';
import { useWorkspace } from '../../context/WorkspaceContext';

interface RelationshipGraphViewProps {
  entities: Entity[];
  relationships: Relationship[];
  nodes: GraphNode[];
  stickyNotes: StickyNote[];
  onUpdateNodes: (nodes: GraphNode[]) => void;
  onUpdateStickyNotes: (notes: StickyNote[]) => void;
  onSelectEntityForCodex: (entity: Entity) => void;
  onSelectView?: (view: ViewType) => void;
}

/**
 * GRAFO DE RELACIONES & LIENZO NARRATIVO — ISEKAISER ENGINE
 * ============================================================================
 * Motor propio de nodos y aristas (libre de dependencias de React Flow).
 *
 * Características:
 *  - Matemática de lienzo de alta precisión (Pan & Zoom centrado en cursor).
 *  - Aristas curvas Bézier cúbicas con etiquetas bidireccionales y flechas direccionales.
 *  - Soporte de distribución automática (Fuerza Dirigida, Circular, Jerárquica, Rejilla).
 *  - Persistencia de posiciones y notas en IndexedDB.
 *  - Búsqueda en vivo y filtrado simultáneo por Acto, Tipo de Entidad y Categoría de Relación.
 *  - Minimapa interactivo y menú contextual (clic derecho).
 *  - Arrastre de relaciones interactivas desde las tarjetas.
 */
export const RelationshipGraphView: React.FC<RelationshipGraphViewProps> = ({
  entities,
  relationships,
  nodes,
  stickyNotes,
  onUpdateNodes,
  onUpdateStickyNotes,
  onSelectEntityForCodex,
  onSelectView,
}) => {
  const workspace = useWorkspace();

  return (
    <div className="w-full h-[calc(100vh-4rem)] relative overflow-hidden bg-[#F7F4EE]">
      <IsekaiserGraphCanvas
        entities={entities}
        relationships={relationships}
        nodes={nodes}
        stickyNotes={stickyNotes}
        onUpdateNodes={onUpdateNodes}
        onUpdateStickyNotes={onUpdateStickyNotes}
        onSelectEntityForCodex={onSelectEntityForCodex}
        onSelectView={onSelectView}
        acts={workspace.activeProject?.acts}
        onOpenCreateEntityModal={workspace.openCreateEntityModal}
        onCreateRelationship={workspace.createRelationship}
        onUpdateRelationship={workspace.updateRelationship}
        onDeleteRelationship={workspace.deleteRelationship}
      />
    </div>
  );
};