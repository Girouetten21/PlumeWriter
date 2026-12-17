import React from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { WritingWorkspaceView } from './WritingWorkspaceView';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ViewTransition } from '../../components/ViewTransition';

export default function WritingPage() {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const [searchParams] = useSearchParams();
  const sceneId = searchParams.get('sceneId') || undefined;
  const { projects, activeProject, entities, updateProject, setSelectedEntity, setActiveProject, isFocusMode } = useWorkspace();

  // If navigating directly to a specific project, select it.
  const project = projectId
    ? projects.find(p => p.id === projectId) ?? activeProject
    : activeProject;

  React.useEffect(() => {
    if (projectId && project.id !== activeProject.id) {
      setActiveProject(project);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, project.id]);

  return (
    <ViewTransition>
      <WritingWorkspaceView
        project={project}
        entities={entities}
        onUpdateProject={updateProject}
        onSelectEntityForCodex={setSelectedEntity}
        onSelectView={(view) => navigate(view === 'projects' ? '/' : `/${view}`)}
        isFocusMode={isFocusMode}
        initialSceneId={sceneId}
      />
    </ViewTransition>
  );
}