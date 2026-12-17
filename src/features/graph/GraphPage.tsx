import React from 'react';
import { useNavigate } from 'react-router-dom';
import { RelationshipGraphView } from './RelationshipGraphView';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ViewTransition } from '../../components/ViewTransition';

export default function GraphPage() {
  const navigate = useNavigate();
  const {
    entities, relationships, nodes, stickyNotes,
    updateNodes, updateStickyNotes, setSelectedEntity
  } = useWorkspace();

  return (
    <ViewTransition>
      <RelationshipGraphView
        entities={entities}
        relationships={relationships}
        nodes={nodes}
        stickyNotes={stickyNotes}
        onUpdateNodes={updateNodes}
        onUpdateStickyNotes={updateStickyNotes}
        onSelectEntityForCodex={setSelectedEntity}
        onSelectView={(view) => navigate(view === 'projects' ? '/' : `/${view}`)}
      />
    </ViewTransition>
  );
}