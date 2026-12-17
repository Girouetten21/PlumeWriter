import { create } from 'zustand';
import {
  Project, Entity, Relationship, GraphNode, StickyNote, Plotline, MatrixEvent,
} from '../types';
import {
  db,
  createSnapshot, listSnapshots, restoreSnapshot, deleteSnapshot, exportAllData,
  validateProject, validateEntity, validateRelationship, validateGraphNode,
  validateStickyNote, validatePlotline, validateMatrixEvent,
  type Snapshot,
} from '../db/db';
import type { AllData } from '../db/db';
import {
  exportToFolder,
  exportToJsonFile,
  exportProjectToJson,
  exportEntitiesToJson,
  exportGraphToJson,
  exportTimelineToJson,
} from '../lib/fileSystem';
import { exportPortableZipArchive } from '../lib/portableZip';

/**
 * STORE GLOBAL (Zustand) — Isekaiser
 * =============================================================================
 *
 * ¿QUÉ ES ZUSTAND Y POR QUÉ LO USAMOS?
 * ------------------------------------
 * Zustand es una librería mínima de estado global para React. A diferencia de
 * Context (que actualmente usamos en `WorkspaceContext`), Zustand:
 *  - Es **fácil de testear** y usar fuera de React.
 *  - Permite **suscribirse a slces** (sub-estados) y evitar renders innecesarios.
 *  - Tiene un API minimalista (`create`, `get`, `set`).
 *
 * ¿POR QUÉ UN SOLO STORE EN LUGAR DE VARIOS?
 * ------------------------------------------
 * Aunque el plan mencionaba stores por dominio, este store central actúa como la
 * "fuente única de verdad" en memoria, delegando la persistencia a Dexie. Al ser
 * los datos del workspace (proyectos, entidades, grafo, timeline) un conjunto
 * fuertemente acoplado, un solo store hac e más fácil:
 *  - Re-hidratar todo el estado desde IndexedDB al arrancar.
 *  - Guardar colectivamente / colocar en cascada (p.ej. al crear una entidad,
 *    también se crea su nodo en el grafo).
 *
 * Si más adelante el dominio crece, es trivial extraer store por dominio
 * (projectsStore, entitiesStore...) manteniendo esta arquitectura.
 */

interface WorkspaceStore {
  // Data (hidratada desde Dexie)
  hydrated: boolean;
  projects: Project[];
  activeProject: Project | null;
  entities: Entity[];
  selectedEntity: Entity | null;
  relationships: Relationship[];
  graphNodes: GraphNode[];
  stickyNotes: StickyNote[];
  plotlines: Plotline[];
  matrixEvents: MatrixEvent[];

  // Hydration
  hydrate: (data: HydrationData) => void;
  setActiveProject: (p: Project) => void;
  setSelectedEntity: (e: Entity) => void;

  // CRUD project
  updateProject: (p: Project) => Promise<void>;
  createProject: (p: Project) => Promise<void>;

  // CRUD entity
  createEntity: (e: Entity) => Promise<void>;
  updateEntity: (e: Entity) => Promise<void>;
  deleteEntity: (id: string) => Promise<void>;
  duplicateEntity: (id: string) => Promise<Entity | null>;

  // CRUD relationships
  createRelationship: (r: Relationship) => Promise<void>;
  updateRelationship: (r: Relationship) => Promise<void>;
  deleteRelationship: (id: string) => Promise<void>;

  // Graph / timeline
  updateNodes: (nodes: GraphNode[]) => Promise<void>;
  updateStickyNotes: (notes: StickyNote[]) => Promise<void>;
  updateMatrixEvents: (events: MatrixEvent[]) => Promise<void>;
  updatePlotlines: (plotlines: Plotline[]) => Promise<void>;

  // Backup / restore / export
  backupNow: (label?: string) => Promise<Snapshot | null>;
  getSnapshots: () => Promise<Snapshot[]>;
  restoreFromSnapshot: (id: string) => Promise<void>;
  removeSnapshot: (id: string) => Promise<void>;
  // File System Access
  exportToFolder: () => Promise<void>;
  exportToJson: () => Promise<boolean>;
  exportToZip: () => Promise<boolean>;
  restoreFromBackupData: (data: AllData) => Promise<void>;
  exportIndividual: (type: 'project' | 'entities' | 'graph' | 'timeline') => Promise<boolean>;
  // Estado global de UI (modales y Focus Mode)
  isFocusMode: boolean;
  setIsFocusMode: (open: boolean) => void;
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

export interface HydrationData {
  projects: Project[];
  entities: Entity[];
  relationships: Relationship[];
  graphNodes: GraphNode[];
  stickyNotes: StickyNote[];
  plotlines: Plotline[];
  matrixEvents: MatrixEvent[];
}

export const useWorkspaceStore = create<WorkspaceStore>()((set, get) => ({

  // ---------------------------------------------------------------------------
  // ESTADO INICIAL (vacío; se hidrata al arrancar desde Dexie)
  // ---------------------------------------------------------------------------
  projects: [],
  activeProject: null,
  entities: [],
  selectedEntity: null,
  relationships: [],
  graphNodes: [],
  stickyNotes: [],
  plotlines: [],
  matrixEvents: [],
  hydrated: false,

  // ---------------------------------------------------------------------------
  // HYDRATE (cargar todo desde IndexedDB una sola vez al abrir la app)
  // ---------------------------------------------------------------------------
  hydrate: (data) => {
    set({
      projects: data.projects,
      activeProject: (() => {
        try {
          const savedId = localStorage.getItem('isekaiser_active_project_id');
          if (savedId) {
            const found = data.projects.find((p) => p.id === savedId);
            if (found) return found;
          }
        } catch { }
        return data.projects[0] ?? null;
      })(),
      entities: data.entities,
      selectedEntity: data.entities[0] ?? null,
      relationships: data.relationships,
      graphNodes: data.graphNodes,
      stickyNotes: data.stickyNotes,
      plotlines: data.plotlines,
      matrixEvents: data.matrixEvents,
      hydrated: true,
    });
  },

  // ---------------------------------------------------------------------------
  // SELECTORES (no persisten, solo son estado de navegación en memoria)
  // ---------------------------------------------------------------------------
  setActiveProject: (p) => {
    try {
      localStorage.setItem('isekaiser_active_project_id', p.id);
    } catch {
      // ignore
    }
    set({ activeProject: p });
  },
  setSelectedEntity: (e) => set({ selectedEntity: e }),

  // ---------------------------------------------------------------------------
  // ESTADO DE UI GLOBAL (Modales y Focus Mode)
  // ---------------------------------------------------------------------------
  isFocusMode: false,
  setIsFocusMode: (open) => set({ isFocusMode: open }),
  isCmdKOpen: false,
  setIsCmdKOpen: (open) => set({ isCmdKOpen: open }),
  isCreateProjectOpen: false,
  setIsCreateProjectOpen: (open) => set({ isCreateProjectOpen: open }),
  isCreateEntityOpen: false,
  setIsCreateEntityOpen: (open) => set({ isCreateEntityOpen: open }),
  editingEntity: null,
  setEditingEntity: (entity) => set({ editingEntity: entity }),
  openCreateEntityModal: () => set({ editingEntity: null, isCreateEntityOpen: true }),
  openEditEntityModal: (entity) => set({ editingEntity: entity, isCreateEntityOpen: true }),

  // ---------------------------------------------------------------------------
  // PROJECT
  // ---------------------------------------------------------------------------
  updateProject: async (updated) => {
    const valid = validateProject(updated);
    set((state) => ({
      projects: state.projects.map((p) => (p.id === valid.id ? valid : p)),
      activeProject: state.activeProject?.id === valid.id ? valid : state.activeProject,
    }));
    await db.projects.put(valid as Project);
  },

  createProject: async (newProj) => {
    try {
      localStorage.setItem('isekaiser_active_project_id', newProj.id);
    } catch { }
    const valid = validateProject(newProj);
    set((state) => ({
      projects: [valid as Project, ...state.projects],
      activeProject: valid as Project,
    }));
    await db.projects.put(valid as Project);
  },

  createEntity: async (newEnt) => {
    const valid = validateEntity(newEnt);
    // Asignar la entidad al proyecto activo (aislamiento de datos por proyecto).
    const activeProjectId = useWorkspaceStore.getState().activeProject?.id;
    const scopedEntity = activeProjectId ? { ...valid, projectId: activeProjectId } : valid;
    const newNode: GraphNode = {
      id: `gn-${Date.now()}`,
      entityId: valid.id,
      x: 200 + Math.random() * 200,
      y: 200 + Math.random() * 200,
      projectId: activeProjectId,
    };
    validateGraphNode(newNode);

    set((state) => ({
      entities: [...state.entities, scopedEntity as Entity],
      graphNodes: [...state.graphNodes, newNode],
    }));
    await Promise.all([
      db.entities.put(scopedEntity as Entity),
      db.graphNodes.put(newNode),
    ]);
  },

  duplicateEntity: async (entityId: string) => {
    const state = useWorkspaceStore.getState();
    const source = state.entities.find((e) => e.id === entityId);
    if (!source) return null;

    const activeProjectId = state.activeProject?.id;
    const newId = `ent-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const clonedEntity: Entity = {
      ...source,
      id: newId,
      name: `${source.name} (Copia)`,
      projectId: activeProjectId || source.projectId,
      biometrics: source.biometrics ? { ...source.biometrics, habitualGestures: [...(source.biometrics.habitualGestures || [])] } : undefined,
      psychology: source.psychology ? {
        ...source.psychology,
        phobias: [...(source.psychology.phobias || [])],
        favoriteFoods: [...(source.psychology.favoriteFoods || [])],
        dislikes: [...(source.psychology.dislikes || [])],
      } : undefined,
      skills: source.skills ? [...source.skills] : undefined,
      tags: source.tags ? [...source.tags] : undefined,
    };

    const valid = validateEntity(clonedEntity);
    const newNode: GraphNode = {
      id: `gn-${Date.now()}`,
      entityId: valid.id,
      x: 250 + Math.random() * 200,
      y: 250 + Math.random() * 200,
      projectId: activeProjectId,
    };
    validateGraphNode(newNode);

    set((s) => ({
      entities: [...s.entities, valid as Entity],
      graphNodes: [...s.graphNodes, newNode],
      selectedEntity: valid as Entity,
    }));

    await Promise.all([
      db.entities.put(valid as Entity),
      db.graphNodes.put(newNode),
    ]);

    return valid as Entity;
  },

  updateEntity: async (updatedEnt) => {
    const valid = validateEntity(updatedEnt);
    const state = useWorkspaceStore.getState();
    const oldEntity = state.entities.find((e) => e.id === valid.id);
    const activeProjectId = state.activeProject?.id;
    const scopedEntity = valid.projectId ? valid : (activeProjectId ? { ...valid, projectId: activeProjectId } : valid);

    let updatedProjects = state.projects;
    let projectsChanged = false;

    if (oldEntity && oldEntity.name !== valid.name) {
      const oldName = oldEntity.name;
      const newName = valid.name;
      const mentionRegex = new RegExp('@' + oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[\\s,.;:!?)\\]}<>"\\\']|$)', 'g');

      updatedProjects = state.projects.map((proj) => {
        let projChanged = false;
        const updatedActs = proj.acts.map((act) => ({
          ...act,
          chapters: act.chapters.map((chap) => ({
            ...chap,
            scenes: chap.scenes.map((sc) => {
              let scChanged = false;
              let newContent = sc.content;
              if (newContent && newContent.includes('@' + oldName)) {
                newContent = newContent.replace(mentionRegex, '@' + newName);
                scChanged = true;
              }

              let newBlocks = sc.blocks;
              if (newBlocks) {
                newBlocks = newBlocks.map((b) => {
                  if (b.text && b.text.includes('@' + oldName)) {
                    scChanged = true;
                    return { ...b, text: b.text.replace(mentionRegex, '@' + newName) };
                  }
                  return b;
                });
              }

              if (scChanged) {
                projChanged = true;
                return {
                  ...sc,
                  content: newContent,
                  blocks: newBlocks,
                };
              }
              return sc;
            }),
          })),
        }));

        if (projChanged) {
          projectsChanged = true;
          return { ...proj, acts: updatedActs };
        }
        return proj;
      });
    }

    const nextActiveProject = state.activeProject
      ? (updatedProjects.find((p) => p.id === state.activeProject?.id) ?? state.activeProject)
      : null;

    set((state) => ({
      entities: state.entities.map((e) => (e.id === scopedEntity.id ? (scopedEntity as Entity) : e)),
      selectedEntity: state.selectedEntity?.id === scopedEntity.id ? (scopedEntity as Entity) : state.selectedEntity,
      projects: updatedProjects,
      activeProject: nextActiveProject,
    }));

    if (projectsChanged) {
      await db.transaction('rw', db.entities, db.projects, async () => {
        await db.entities.put(scopedEntity as Entity);
        await db.projects.bulkPut(updatedProjects as Project[]);
      });
    } else {
      await db.entities.put(scopedEntity as Entity);
    }
  },

  createRelationship: async (newRel) => {
    const valid = validateRelationship(newRel);
    const activeProjectId = useWorkspaceStore.getState().activeProject?.id;
    const scopedRel = activeProjectId ? { ...valid, projectId: activeProjectId } : valid;

    set((state) => ({
      relationships: [...state.relationships, scopedRel as Relationship],
    }));
    await db.relationships.put(scopedRel as Relationship);
  },

  updateRelationship: async (updatedRel) => {
    const valid = validateRelationship(updatedRel);
    const activeProjectId = useWorkspaceStore.getState().activeProject?.id;
    const scopedRel = activeProjectId ? { ...valid, projectId: activeProjectId } : valid;

    set((state) => ({
      relationships: state.relationships.map((r) => (r.id === updatedRel.id ? (scopedRel as Relationship) : r)),
    }));
    await db.relationships.put(scopedRel as Relationship);
  },

  deleteRelationship: async (relId: string) => {
    set((state) => ({
      relationships: state.relationships.filter((r) => r.id !== relId),
    }));
    await db.relationships.delete(relId);
  },

  deleteEntity: async (entityId: string) => {
    const state = useWorkspaceStore.getState();
    const entityToDelete = state.entities.find((e) => e.id === entityId);
    if (!entityToDelete) return;

    const entityName = entityToDelete.name;
    const mentionRegex = new RegExp('@' + entityName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');

    // 1. Transform all scenes in all projects to replace @EntityName with EntityName (plain text)
    const updatedProjects = state.projects.map((proj) => {
      let changed = false;
      const updatedActs = proj.acts.map((act) => ({
        ...act,
        chapters: act.chapters.map((chap) => ({
          ...chap,
          scenes: chap.scenes.map((sc) => {
            let scChanged = false;
            let newContent = sc.content;
            if (newContent && newContent.includes('@' + entityName)) {
              newContent = newContent.replace(mentionRegex, entityName);
              scChanged = true;
            }

            let newBlocks = sc.blocks;
            if (newBlocks) {
              newBlocks = newBlocks.map((b) => {
                if (b.text && b.text.includes('@' + entityName)) {
                  scChanged = true;
                  return { ...b, text: b.text.replace(mentionRegex, entityName) };
                }
                return b;
              });
            }

            let detected = sc.detectedEntityIds;
            if (detected && detected.includes(entityId)) {
              detected = detected.filter((id) => id !== entityId);
              scChanged = true;
            }

            let manual = sc.pageManualEntities;
            if (manual) {
              let manualChanged = false;
              const nextManual: Record<string, string[]> = {};
              for (const [k, v] of Object.entries(manual)) {
                const filtered = v.filter((id) => id !== entityId);
                if (filtered.length !== v.length) manualChanged = true;
                nextManual[k] = filtered;
              }
              if (manualChanged) {
                manual = nextManual;
                scChanged = true;
              }
            }

            if (scChanged) {
              changed = true;
              return {
                ...sc,
                content: newContent,
                blocks: newBlocks,
                detectedEntityIds: detected,
                pageManualEntities: manual,
              };
            }
            return sc;
          }),
        })),
      }));

      return changed ? { ...proj, acts: updatedActs } : proj;
    });

    const nextEntities = state.entities.filter((e) => e.id !== entityId);
    const nextSelected = state.selectedEntity?.id === entityId ? (nextEntities[0] ?? null) : state.selectedEntity;
    const nextNodes = state.graphNodes.filter((n) => n.entityId !== entityId);
    const nextRelationships = state.relationships.filter(
      (r) => r.sourceEntityId !== entityId && r.targetEntityId !== entityId
    );

    const nextActiveProject = state.activeProject
      ? (updatedProjects.find((p) => p.id === state.activeProject?.id) ?? state.activeProject)
      : null;

    set({
      entities: nextEntities,
      selectedEntity: nextSelected,
      graphNodes: nextNodes,
      relationships: nextRelationships,
      projects: updatedProjects,
      activeProject: nextActiveProject,
    });

    await db.transaction('rw', db.entities, db.graphNodes, db.relationships, db.projects, async () => {
      await db.entities.delete(entityId);
      const nodeIds = state.graphNodes.filter((n) => n.entityId === entityId).map((n) => n.id);
      await db.graphNodes.bulkDelete(nodeIds);
      const relIds = state.relationships
        .filter((r) => r.sourceEntityId === entityId || r.targetEntityId === entityId)
        .map((r) => r.id);
      await db.relationships.bulkDelete(relIds);
      for (const p of updatedProjects) {
        await db.projects.put(p);
      }
    });
  },

  // ---------------------------------------------------------------------------
  // GRAPH / TIMELINE (persist: each slice back to Dexie)
  // ---------------------------------------------------------------------------
  updateNodes: async (nodes) => {
    nodes.forEach(validateGraphNode);
    set({ graphNodes: nodes });
    await db.transaction('rw', db.graphNodes, async () => {
      await db.graphNodes.clear();
      await db.graphNodes.bulkPut(nodes as GraphNode[]);
    });
  },

  updateStickyNotes: async (notes) => {
    notes.forEach(validateStickyNote);
    set({ stickyNotes: notes });
    await db.transaction('rw', db.stickyNotes, async () => {
      await db.stickyNotes.clear();
      await db.stickyNotes.bulkPut(notes as StickyNote[]);
    });
  },

  updateMatrixEvents: async (events) => {
    events.forEach(validateMatrixEvent);
    set({ matrixEvents: events });
    await db.transaction('rw', db.matrixEvents, async () => {
      await db.matrixEvents.clear();
      await db.matrixEvents.bulkPut(events as MatrixEvent[]);
    });
  },

  updatePlotlines: async (plotlines) => {
    plotlines.forEach(validatePlotline);
    set({ plotlines });
    await db.transaction('rw', db.plotlines, async () => {
      await db.plotlines.clear();
      await db.plotlines.bulkPut(plotlines as Plotline[]);
    });
  },

  // ---------------------------------------------------------------------------
  // BACKUP / RESTORE / EXPORT
  // ---------------------------------------------------------------------------
  backupNow: async (label) => {
    return createSnapshot(label || 'Backup manual');
  },
  getSnapshots: async () => {
    return listSnapshots();
  },
  restoreFromSnapshot: async (id) => {
    const all = await listSnapshots();
    const snap = all.find((s) => s.id === id);
    if (!snap) throw new Error('Snapshot no encontrado');
    const restored = await restoreSnapshot(snap);
    // Re-hidratar el store con los datos restaurados
    set({
      projects: restored.projects as Project[],
      activeProject: (restored.projects[0] as Project | undefined) ?? null,
      entities: restored.entities as Entity[],
      selectedEntity: (restored.entities[0] as Entity | undefined) ?? null,
      relationships: restored.relationships as Relationship[],
      graphNodes: restored.graphNodes as GraphNode[],
      stickyNotes: restored.stickyNotes as StickyNote[],
      plotlines: restored.plotlines as Plotline[],
      matrixEvents: restored.matrixEvents as MatrixEvent[],
    });
  },
  removeSnapshot: async (id) => {
    await deleteSnapshot(id);
  },
  exportToFolder: async () => {
    const data = await exportAllData();
    await exportToFolder(data);
  },
  exportToJson: async () => {
    const data = await exportAllData();
    return exportToJsonFile(data);
  },
  exportToZip: async () => {
    const data = await exportAllData();
    const activeProj = get().activeProject;
    return exportPortableZipArchive(data, activeProj?.title || 'isekaier-proyect');
  },
  restoreFromBackupData: async (data: AllData) => {
    // Validar colecciones completas antes de persistir
    data.projects.forEach(validateProject);
    data.entities.forEach(validateEntity);
    data.relationships.forEach(validateRelationship);
    data.graphNodes.forEach(validateGraphNode);
    data.stickyNotes.forEach(validateStickyNote);
    data.plotlines.forEach(validatePlotline);
    data.matrixEvents.forEach(validateMatrixEvent);

    // Escribir en IndexedDB de forma atómica
    await db.transaction(
      'rw',
      [
        db.projects,
        db.entities,
        db.relationships,
        db.graphNodes,
        db.stickyNotes,
        db.plotlines,
        db.matrixEvents,
      ],
      async () => {
        await Promise.all([
          db.projects.clear(),
          db.entities.clear(),
          db.relationships.clear(),
          db.graphNodes.clear(),
          db.stickyNotes.clear(),
          db.plotlines.clear(),
          db.matrixEvents.clear(),
        ]);
        if (data.projects.length) await db.projects.bulkPut(data.projects as Project[]);
        if (data.entities.length) await db.entities.bulkPut(data.entities as Entity[]);
        if (data.relationships.length) await db.relationships.bulkPut(data.relationships as Relationship[]);
        if (data.graphNodes.length) await db.graphNodes.bulkPut(data.graphNodes as GraphNode[]);
        if (data.stickyNotes.length) await db.stickyNotes.bulkPut(data.stickyNotes as StickyNote[]);
        if (data.plotlines.length) await db.plotlines.bulkPut(data.plotlines as Plotline[]);
        if (data.matrixEvents.length) await db.matrixEvents.bulkPut(data.matrixEvents as MatrixEvent[]);
      }
    );

    // Rehidratar store en memoria
    set({
      projects: data.projects as Project[],
      activeProject: (data.projects[0] as Project | undefined) ?? null,
      entities: data.entities as Entity[],
      selectedEntity: (data.entities[0] as Entity | undefined) ?? null,
      relationships: data.relationships as Relationship[],
      graphNodes: data.graphNodes as GraphNode[],
      stickyNotes: data.stickyNotes as StickyNote[],
      plotlines: data.plotlines as Plotline[],
      matrixEvents: data.matrixEvents as MatrixEvent[],
    });
  },
  exportIndividual: async (type: 'project' | 'entities' | 'graph' | 'timeline'): Promise<boolean> => {
    const state = get();
    if (type === 'project') {
      const activeProj = state.activeProject || state.projects[0];
      if (!activeProj) throw new Error('No hay proyecto activo para exportar');
      return exportProjectToJson(activeProj);
    }
    if (type === 'entities') {
      return exportEntitiesToJson(state.entities, state.activeProject?.title);
    }
    if (type === 'graph') {
      return exportGraphToJson(state.graphNodes, state.stickyNotes, state.activeProject?.title);
    }
    if (type === 'timeline') {
      return exportTimelineToJson(state.plotlines, state.matrixEvents, state.activeProject?.title);
    }
    return false;
  },
}));

// ---------------------------------------------------------------------------
// SINCRONIZACIÓN AUTOMÁTICA CON CARPETA DE DISCO DEL PROYECTO
// ---------------------------------------------------------------------------
let diskSyncTimer: ReturnType<typeof setTimeout> | null = null;
let lastSyncedJson = '';

export function syncWorkspaceToDisk() {
  if (diskSyncTimer) clearTimeout(diskSyncTimer);
  diskSyncTimer = setTimeout(async () => {
    try {
      const state = useWorkspaceStore.getState();
      if (!state.hydrated || state.projects.length === 0) return;
      const payload: HydrationData = {
        projects: state.projects,
        entities: state.entities,
        relationships: state.relationships,
        graphNodes: state.graphNodes,
        stickyNotes: state.stickyNotes,
        plotlines: state.plotlines,
        matrixEvents: state.matrixEvents,
      };
      const jsonStr = JSON.stringify(payload);
      if (jsonStr === lastSyncedJson) return; // Sin cambios reales en los datos
      lastSyncedJson = jsonStr;

      if (typeof window !== 'undefined' && window.isekaiserDesktop?.writeWorkspace) {
        await window.isekaiserDesktop.writeWorkspace(jsonStr);
      } else {
        await fetch('/api/storage/workspace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: jsonStr,
        });
      }
    } catch {
      // Ignorar si el endpoint no está disponible
    }
  }, 1000);
}

// Suscribirse a cambios del store para persistir en disco en tiempo real
useWorkspaceStore.subscribe((state: WorkspaceStore) => {
  if (state.hydrated) {
    syncWorkspaceToDisk();
  }
});