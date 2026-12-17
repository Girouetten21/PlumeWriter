import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { TopBar } from './components/TopBar';
import { CmdKModal } from './components/CmdKModal';
import { NewProjectModal } from './components/NewProjectModal';
import { NewEntityModal } from './components/NewEntityModal';
import { ToastContainer } from './components/ToastContainer';
import { GlobalFindReplaceModal } from './features/writing/GlobalFindReplaceModal';
import {
  CodexSkeleton,
  DashboardSkeleton,
  GraphSkeleton,
  TimelineSkeleton,
  WritingSkeleton,
} from './components/skeletons/ViewSkeletons';
import { startAutoSnapshotService, stopAutoSnapshotService } from './services/snapshotService';

// Lazy-load page features (code-splitting)
const ProjectsPage = lazy(() => import('./features/projects/ProjectsPage'));
const WritingPage = lazy(() => import('./features/writing/WritingPage'));
const CodexPage = lazy(() => import('./features/codex/CodexPage'));
const GraphPage = lazy(() => import('./features/graph/GraphPage'));
const TimelinePage = lazy(() => import('./features/timeline/TimelinePage'));
const AnalyticsPage = lazy(() => import('./features/analytics/AnalyticsPage'));

// Atajos de teclado globales inmutables del sistema (Fase 7)
function GlobalShortcuts() {
  const { isCmdKOpen, setIsCmdKOpen } = useWorkspace();
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Ctrl + K -> Paleta de Comandos y Atajos
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCmdKOpen(!isCmdKOpen);
        return;
      }

      // 1b. Ctrl + Shift + H -> Buscar y Reemplazar Global
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('isekaiser:open-global-replace'));
        return;
      }

      // 2. Ctrl + , -> Abrir Modal de Ajustes (Settings)
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('isekaiser:open-settings'));
        return;
      }

      // 3. Ctrl + S -> Guardar manual (Inmutable)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('isekaiser:manual-save'));
        return;
      }

      // 4. Ctrl + 1 a Ctrl + 5 -> Navegación rápida entre vistas principales
      const target = e.target as HTMLElement | null;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.getAttribute('contenteditable') === 'true');

      if ((e.metaKey || e.ctrlKey) && !isInput) {
        if (e.key === '1') {
          e.preventDefault();
          navigate('/');
        } else if (e.key === '2') {
          e.preventDefault();
          navigate('/writing');
        } else if (e.key === '3') {
          e.preventDefault();
          navigate('/codex');
        } else if (e.key === '4') {
          e.preventDefault();
          navigate('/graph');
        } else if (e.key === '5') {
          e.preventDefault();
          navigate('/timeline');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCmdKOpen, setIsCmdKOpen, navigate]);

  return null;
}

function AppLayout() {
  // Iniciar servicio de instantáneas automáticas periódicas (cada 30 min) en IndexedDB
  useEffect(() => {
    startAutoSnapshotService(30 * 60 * 1000);
    return () => {
      stopAutoSnapshotService();
    };
  }, []);

  return (
    <div className="w-full min-h-screen bg-[var(--bg-app,#F7F4EE)] text-[var(--text-primary,#2C221E)] flex flex-col font-sans selection:bg-[#FDF3D8] selection:text-[#8A6A1C] transition-colors duration-200">
      <TopBar />
      <GlobalShortcuts />
      <div className="flex-1 w-full relative">
        <Routes>
          <Route
            path="/"
            element={
              <Suspense fallback={<DashboardSkeleton />}>
                <ProjectsPage />
              </Suspense>
            }
          />
          <Route
            path="/writing"
            element={
              <Suspense fallback={<WritingSkeleton />}>
                <WritingPage />
              </Suspense>
            }
          />
          <Route
            path="/writing/:projectId"
            element={
              <Suspense fallback={<WritingSkeleton />}>
                <WritingPage />
              </Suspense>
            }
          />
          <Route
            path="/codex"
            element={
              <Suspense fallback={<CodexSkeleton />}>
                <CodexPage />
              </Suspense>
            }
          />
          <Route
            path="/graph"
            element={
              <Suspense fallback={<GraphSkeleton />}>
                <GraphPage />
              </Suspense>
            }
          />
          <Route
            path="/timeline"
            element={
              <Suspense fallback={<TimelineSkeleton />}>
                <TimelinePage />
              </Suspense>
            }
          />
          <Route
            path="/timeline/:projectId"
            element={
              <Suspense fallback={<TimelineSkeleton />}>
                <TimelinePage />
              </Suspense>
            }
          />
          <Route
            path="/analytics"
            element={
              <Suspense fallback={<DashboardSkeleton />}>
                <AnalyticsPage />
              </Suspense>
            }
          />
          <Route
            path="/goals"
            element={
              <Suspense fallback={<DashboardSkeleton />}>
                <ProjectsPage defaultTab="goals" />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      {/* Global Modals & Toasts */}
      <CmdKModal />
      <GlobalFindReplaceModal />
      <NewProjectModal />
      <NewEntityModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  const isDesktopProtocol =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' || Boolean(window.isekaiserDesktop?.isDesktop));
  const Router = isDesktopProtocol ? HashRouter : BrowserRouter;

  return (
    <Router>
      <WorkspaceProvider>
        <AppLayout />
      </WorkspaceProvider>
    </Router>
  );
}