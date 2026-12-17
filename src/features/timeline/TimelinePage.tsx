import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MatrixTimelineView } from './MatrixTimelineView';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ViewTransition } from '../../components/ViewTransition';

export default function TimelinePage() {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { projects, activeProject, plotlines, matrixEvents, updateMatrixEvents, updatePlotlines, updateProject, setActiveProject } = useWorkspace();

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
      <MatrixTimelineView
        project={project}
        plotlines={plotlines}
        matrixEvents={matrixEvents}
        onUpdateMatrixEvents={updateMatrixEvents}
        onUpdatePlotlines={updatePlotlines}
        onUpdateProject={updateProject}
        onSelectView={(view) => navigate(view === 'projects' ? '/' : `/${view}`)}
      />
    </ViewTransition>
  );
}