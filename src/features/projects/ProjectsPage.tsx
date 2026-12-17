import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ProjectsDashboardView } from './ProjectsDashboardView';
import { AnalyticsDashboardView } from '../analytics/AnalyticsDashboardView';
import { ProjectGoalsView } from '../goals/ProjectGoalsView';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useTranslation, pickLocale } from '../../i18n/translations';
import { BookOpen, BarChart3, Target } from 'lucide-react';
import { ViewTransition } from '../../components/ViewTransition';

interface ProjectsPageProps {
  defaultTab?: 'projects' | 'analytics' | 'goals';
}

export default function ProjectsPage({ defaultTab }: ProjectsPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, lang } = useTranslation();
  const {
    projects,
    activeProject,
    setActiveProject,
    setIsCreateProjectOpen,
    entities,
  } = useWorkspace();

  const queryTab = searchParams.get('tab') as 'projects' | 'analytics' | 'goals' | null;
  const [tab, setTab] = useState<'projects' | 'analytics' | 'goals'>(
    defaultTab || queryTab || 'projects'
  );

  useEffect(() => {
    if (defaultTab) {
      setTab(defaultTab);
    } else if (queryTab === 'analytics' || queryTab === 'projects' || queryTab === 'goals') {
      setTab(queryTab);
    }
  }, [defaultTab, queryTab]);

  const handleTabChange = (newTab: 'projects' | 'analytics' | 'goals') => {
    setTab(newTab);
    setSearchParams(newTab === 'projects' ? {} : { tab: newTab });
  };

  const pendingGoalsCount = (activeProject?.goals || []).filter((g) => !g.completed).length;

  return (
    <ViewTransition>
      <div className="w-full flex flex-col">
      {/* Top Switcher Navigation Bar (Projects vs Narrative Analytics vs Goals) */}
      <div className="w-full bg-[#EFECE6]/90 dark:bg-[#1B1714]/90 backdrop-blur-md border-b border-[#E0DACF] dark:border-[#332C26] sticky top-16 z-30 px-6 md:px-10 py-3 select-none">
        <div className="max-w-7xl mx-auto flex items-center justify-center">
          {/* Three Toggle Buttons: [Projects] [Narrative Analytics] [Metas y Objetivos] */}
          <div className="inline-flex flex-wrap justify-center p-1 bg-[#E0DACF]/60 dark:bg-[#2C2621] rounded-2xl border border-[#D5CEBF] dark:border-[#3E352D] gap-1 shadow-2xs">
            <button
              onClick={() => handleTabChange('projects')}
              className={`px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${tab === 'projects'
                  ? 'bg-[#FFFDFA] dark:bg-[#1B1714] text-[#2C221E] dark:text-[#EDE6DC] shadow-xs'
                  : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#FFFDFA]/40 dark:hover:bg-[#1B1714]/40'
                }`}
            >
              <BookOpen className="w-4 h-4 text-[#C86D51]" />
              <span>{t.projectsTab || 'Universos y Proyectos'}</span>
              <span className="text-[11px] bg-[#E0DACF] dark:bg-[#3A332C] text-[#6E635B] dark:text-[#A89E92] px-2 py-0.5 rounded-full font-mono">
                {projects.length}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('analytics')}
              className={`px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${tab === 'analytics'
                  ? 'bg-[#FFFDFA] dark:bg-[#1B1714] text-[#2C221E] dark:text-[#EDE6DC] shadow-xs'
                  : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#FFFDFA]/40 dark:hover:bg-[#1B1714]/40'
                }`}
            >
              <BarChart3 className="w-4 h-4 text-[#C86D51]" />
              <span>{t.analyticsTab || 'Narrative Analytics'}</span>
            </button>

            <button
              onClick={() => handleTabChange('goals')}
              className={`px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${tab === 'goals'
                  ? 'bg-[#FFFDFA] dark:bg-[#1B1714] text-[#2C221E] dark:text-[#EDE6DC] shadow-xs'
                  : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#FFFDFA]/40 dark:hover:bg-[#1B1714]/40'
                }`}
            >
              <Target className="w-4 h-4 text-[#C86D51]" />
              <span>{pickLocale(lang, { en: 'Goals & Milestones', es: 'Metas y Objetivos', fr: 'Objectifs & Jalons', it: 'Obiettivi e Traguardi', pt: 'Metas e Objetivos' })}</span>
              {pendingGoalsCount > 0 && (
                <span className="text-[11px] bg-accent text-white px-2 py-0.5 rounded-full font-mono font-bold">
                  {pendingGoalsCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* View Content */}
      <div className="flex-1 w-full">
        {tab === 'projects' ? (
          <ProjectsDashboardView
            projects={projects}
            activeProjectId={activeProject?.id}
            onActivateProject={(project) => setActiveProject(project)}
            onSelectProject={(project) => {
              setActiveProject(project);
              navigate(`/writing/${project.id}`);
            }}
            onSelectView={(view) => navigate(view === 'projects' ? '/' : `/${view}`)}
            onOpenCreateModal={() => setIsCreateProjectOpen(true)}
            onOpenAnalytics={() => handleTabChange('analytics')}
          />
        ) : tab === 'analytics' ? (
          <AnalyticsDashboardView
            project={activeProject}
            entities={entities}
          />
        ) : (
          <ProjectGoalsView
            project={activeProject}
            entities={entities}
          />
        )}
      </div>
    </div>
    </ViewTransition>
  );
}
