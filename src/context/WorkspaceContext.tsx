import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { Project, Entity, Relationship, GraphNode, StickyNote, Plotline, MatrixEvent } from '../types';
import { useWorkspaceStore } from '../stores/useWorkspaceStore';
import { useHydration } from '../stores/useHydration';
import { useSettingsStore } from '../stores/useSettings';
import type { AllData } from '../db/db';

/**
 * WORKSPACE CONTEXT (capa de presentación unificada sobre Zustand + Dexie)
 * ======================================================================
 *
 * Actúa como una fachada sincronizada con `useWorkspaceStore`:
 *   - Lee datos y estado de UI (modales, focus mode) directamente desde `useWorkspaceStore`.
 *   - Aplica aislamiento de datos por proyecto (`scopeId`) para entidades, relaciones, grafo y timeline.
 *   - Conserva el contrato exacto `useWorkspace()` esperado por las páginas existentes.
 */

interface WorkspaceContextValue {
  // Data (desde Zustand; hidratada desde Dexie)
  hydrated: boolean;
  projects: Project[];
  activeProject: Project;
  entities: Entity[];
  selectedEntity: Entity;
  relationships: Relationship[];
  nodes: GraphNode[];
  stickyNotes: StickyNote[];
  plotlines: Plotline[];
  matrixEvents: MatrixEvent[];
  // Project actions
  setActiveProject: (p: Project) => void;
  updateProject: (p: Project) => void;
  createProject: (p: Project) => void;
  // Entity actions
  setSelectedEntity: (e: Entity) => void;
  createEntity: (e: Entity) => Promise<void>;
  updateEntity: (e: Entity) => Promise<void>;
  deleteEntity: (id: string) => Promise<void>;
  duplicateEntity: (id: string) => Promise<Entity | null>;
  // Relationship actions
  createRelationship: (r: Relationship) => Promise<void>;
  updateRelationship: (r: Relationship) => Promise<void>;
  deleteRelationship: (id: string) => Promise<void>;
  // Graph / timeline actions
  updateNodes: (nodes: GraphNode[]) => void;
  updateStickyNotes: (notes: StickyNote[]) => void;
  updateMatrixEvents: (events: MatrixEvent[]) => void;
  updatePlotlines: (plotlines: Plotline[]) => void;
  // Backup / File System
  backupNow: () => Promise<void>;
  exportToJson: () => Promise<boolean>;
  exportToZip: () => Promise<boolean>;
  exportToFolder: () => Promise<void>;
  restoreFromBackupData: (data: AllData) => Promise<void>;
  exportIndividual: (type: 'project' | 'entities' | 'graph' | 'timeline') => Promise<boolean>;
  // Focus / Zen mode (sincronizado en useWorkspaceStore)
  isFocusMode: boolean;
  setIsFocusMode: (open: boolean) => void;
  // Modals (sincronizados en useWorkspaceStore)
  isCmdKOpen: boolean;
  setIsCmdKOpen: (open: boolean) => void;
  isCreateProjectOpen: boolean;
  setIsCreateProjectOpen: (open: boolean) => void;
  isCreateEntityOpen: boolean;
  setIsCreateEntityOpen: (open: boolean) => void;
  editingEntity: Entity | null;
  setEditingEntity: (entity: Entity | null) => void;
  openCreateEntityModal: () => void;
  openEditEntityModal: (entity: Entity) => void;
}

// Fallbacks "seguros" solo para render inicial (mientras hidrata). No persisten.
const FALLBACK_PROJECT: Project = {
  id: 'fallback-proj',
  title: 'Cargando…',
  universeTag: '',
  status: 'Plotting',
  statusColor: 'purple',
  totalWords: 0,
  targetWords: 0,
  chapterCount: 0,
  coverImage: '',
  updatedAt: '',
  acts: [],
};

const FALLBACK_ENTITY: Entity = {
  id: 'fallback-ent',
  name: 'Cargando…',
  type: 'character',
  description: '',
};

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  // --- Persistencia / hidratación (seed + load + hydrate del store) ---
  const hydrated = useHydration();

  // Suscribirse a los slices de datos del store de Zustand
  const projects = useWorkspaceStore((s) => s.projects);
  const activeProject = useWorkspaceStore((s) => s.activeProject);
  const entities = useWorkspaceStore((s) => s.entities);
  const selectedEntity = useWorkspaceStore((s) => s.selectedEntity);
  const relationships = useWorkspaceStore((s) => s.relationships);
  const nodes = useWorkspaceStore((s) => s.graphNodes);
  const stickyNotes = useWorkspaceStore((s) => s.stickyNotes);
  const plotlines = useWorkspaceStore((s) => s.plotlines);
  const matrixEvents = useWorkspaceStore((s) => s.matrixEvents);

  // --- Estado de UI global sincronizado desde Zustand ---
  const isCmdKOpen = useWorkspaceStore((s) => s.isCmdKOpen);
  const setIsCmdKOpen = useWorkspaceStore((s) => s.setIsCmdKOpen);
  const isCreateProjectOpen = useWorkspaceStore((s) => s.isCreateProjectOpen);
  const setIsCreateProjectOpen = useWorkspaceStore((s) => s.setIsCreateProjectOpen);
  const isCreateEntityOpen = useWorkspaceStore((s) => s.isCreateEntityOpen);
  const setIsCreateEntityOpen = useWorkspaceStore((s) => s.setIsCreateEntityOpen);
  const editingEntity = useWorkspaceStore((s) => s.editingEntity);
  const setEditingEntity = useWorkspaceStore((s) => s.setEditingEntity);
  const isFocusMode = useWorkspaceStore((s) => s.isFocusMode);
  const setIsFocusMode = useWorkspaceStore((s) => s.setIsFocusMode);
  const openCreateEntityModal = useWorkspaceStore((s) => s.openCreateEntityModal);
  const openEditEntityModal = useWorkspaceStore((s) => s.openEditEntityModal);

  // Intervalo de autoguardado configurado en Settings (Fase 5)
  const autosaveInterval = useSettingsStore((s) => s.settings.autosaveInterval);
  useEffect(() => {
    if (!autosaveInterval || autosaveInterval <= 0) return;
    const intervalMs = autosaveInterval * 1000;
    const timer = setInterval(async () => {
      try {
        const activeProj = useWorkspaceStore.getState().activeProject;
        if (activeProj && activeProj.id && activeProj.id !== 'fallback-proj') {
          await useWorkspaceStore.getState().updateProject(activeProj);
        }
      } catch {
        // Fallo silencioso en autoguardado de fondo
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [autosaveInterval]);

  // Fallbacks para no romper el tipado mientras no haya datos
  const safeActiveProject: Project = activeProject ?? FALLBACK_PROJECT;
  const safeSelectedEntity: Entity = selectedEntity ?? FALLBACK_ENTITY;

  // ---------------------------------------------------------------------------
  // AISLAMIENTO DE DATOS POR PROYECTO
  // ---------------------------------------------------------------------------
  const firstProjectId = projects[0]?.id;
  const scopeId = safeActiveProject.id !== 'fallback-proj' ? safeActiveProject.id : firstProjectId;

  // Un dato sin `projectId` (legacy/mock) solo es visible en el primer proyecto.
  const belongsToScope = (item: { projectId?: string }) =>
    item.projectId ? item.projectId === scopeId : item.projectId === undefined && scopeId === firstProjectId;

  const scopedEntities = scopeId ? entities.filter(belongsToScope) : entities;
  const scopedRelationships = scopeId ? relationships.filter(belongsToScope) : relationships;
  const scopedNodes = scopeId ? nodes.filter(belongsToScope) : nodes;
  const scopedStickyNotes = scopeId ? stickyNotes.filter(belongsToScope) : stickyNotes;
  const scopedPlotlines = scopeId ? plotlines.filter(belongsToScope) : plotlines;
  const scopedMatrixEvents = scopeId ? matrixEvents.filter(belongsToScope) : matrixEvents;

  const value: WorkspaceContextValue = {
    hydrated,
    projects,
    activeProject: safeActiveProject,
    entities: scopedEntities,
    selectedEntity: safeSelectedEntity,
    relationships: scopedRelationships,
    nodes: scopedNodes,
    stickyNotes: scopedStickyNotes,
    plotlines: scopedPlotlines,
    matrixEvents: scopedMatrixEvents,
    setActiveProject: useWorkspaceStore.getState().setActiveProject,
    updateProject: useWorkspaceStore.getState().updateProject,
    createProject: useWorkspaceStore.getState().createProject,
    setSelectedEntity: useWorkspaceStore.getState().setSelectedEntity,
    createEntity: useWorkspaceStore.getState().createEntity,
    updateEntity: useWorkspaceStore.getState().updateEntity,
    deleteEntity: useWorkspaceStore.getState().deleteEntity,
    duplicateEntity: useWorkspaceStore.getState().duplicateEntity,
    createRelationship: useWorkspaceStore.getState().createRelationship,
    updateRelationship: useWorkspaceStore.getState().updateRelationship,
    deleteRelationship: useWorkspaceStore.getState().deleteRelationship,
    updateNodes: (nextNodes: GraphNode[]) => {
      const allNodes = useWorkspaceStore.getState().graphNodes;
      const otherNodes = scopeId ? allNodes.filter((n) => !belongsToScope(n)) : [];
      const scopedNextNodes = scopeId
        ? nextNodes.map((n) => (n.projectId ? n : { ...n, projectId: scopeId }))
        : nextNodes;
      useWorkspaceStore.getState().updateNodes([...otherNodes, ...scopedNextNodes]);
    },
    updateStickyNotes: (nextNotes: StickyNote[]) => {
      const allStickyNotes = useWorkspaceStore.getState().stickyNotes;
      const otherNotes = scopeId ? allStickyNotes.filter((n) => !belongsToScope(n)) : [];
      const scopedNextNotes = scopeId
        ? nextNotes.map((n) => (n.projectId ? n : { ...n, projectId: scopeId }))
        : nextNotes;
      useWorkspaceStore.getState().updateStickyNotes([...otherNotes, ...scopedNextNotes]);
    },
    updateMatrixEvents: (events: MatrixEvent[]) => {
      const allEvents = useWorkspaceStore.getState().matrixEvents;
      const otherEvents = scopeId ? allEvents.filter((e) => !belongsToScope(e)) : [];
      useWorkspaceStore.getState().updateMatrixEvents([...otherEvents, ...events]);
    },
    updatePlotlines: (newPlotlines: Plotline[]) => {
      const allPlotlines = useWorkspaceStore.getState().plotlines;
      const otherPlotlines = scopeId ? allPlotlines.filter((p) => !belongsToScope(p)) : [];
      useWorkspaceStore.getState().updatePlotlines([...otherPlotlines, ...newPlotlines]);
    },
    backupNow: async () => {
      await useWorkspaceStore.getState().backupNow?.();
    },
    exportToJson: async () => {
      return useWorkspaceStore.getState().exportToJson();
    },
    exportToZip: async () => {
      return useWorkspaceStore.getState().exportToZip();
    },
    exportToFolder: async () => {
      await useWorkspaceStore.getState().exportToFolder?.();
    },
    restoreFromBackupData: async (data: AllData) => {
      await useWorkspaceStore.getState().restoreFromBackupData(data);
    },
    exportIndividual: async (type: 'project' | 'entities' | 'graph' | 'timeline') => {
      return useWorkspaceStore.getState().exportIndividual(type);
    },
    isFocusMode,
    setIsFocusMode,
    isCmdKOpen,
    setIsCmdKOpen,
    isCreateProjectOpen,
    setIsCreateProjectOpen,
    isCreateEntityOpen,
    setIsCreateEntityOpen,
    editingEntity,
    setEditingEntity,
    openCreateEntityModal,
    openEditEntityModal,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
