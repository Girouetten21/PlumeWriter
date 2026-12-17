import React from 'react';
import { useNavigate } from 'react-router-dom';
import { WorldCodexView } from './WorldCodexView';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ViewTransition } from '../../components/ViewTransition';

export default function CodexPage() {
  const navigate = useNavigate();
  const {
    activeProject, entities, relationships, selectedEntity,
    setSelectedEntity, openCreateEntityModal, openEditEntityModal, deleteEntity, duplicateEntity
  } = useWorkspace();

  const projectEntities = entities.filter(
    (e) => !e.projectId || e.projectId === activeProject.id
  );
  const resolvedSelected =
    projectEntities.find((e) => e.id === selectedEntity?.id) ?? projectEntities[0];

  return (
    <ViewTransition>
      <WorldCodexView
        entities={projectEntities}
        relationships={relationships}
        selectedEntity={resolvedSelected}
        onSelectEntity={setSelectedEntity}
        onEditEntity={openEditEntityModal}
        onDeleteEntity={deleteEntity}
        onDuplicateEntity={duplicateEntity}
        onOpenCreateEntityModal={openCreateEntityModal}
        onSelectView={(view) => navigate(view === 'projects' ? '/' : `/${view}`)}
      />
    </ViewTransition>
  );
}
