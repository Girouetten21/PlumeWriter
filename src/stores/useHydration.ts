import { useEffect, useState } from 'react';
import { seedIfEmpty, loadAllData } from '../db/db';
import { useWorkspaceStore, type HydrationData } from './useWorkspaceStore';
import {
  INITIAL_PROJECTS, INITIAL_ENTITIES, INITIAL_RELATIONSHIPS,
  INITIAL_GRAPH_NODES, INITIAL_STICKY_NOTES, INITIAL_PLOTLINES, INITIAL_MATRIX_EVENTS,
} from '../data/mockData';

/**
 * HOOK DE HIDRATACIÓN
 * ============================================================================
 * Es la "encendida" del almacén local. Al montar la app:
 *
 *  1. Si IndexedDB está vacía, siembra el `mockData` demo (una sola vez, la
 *     bandera `seeded` lo evita en posteriores arranques).
 *  2. Carga todos los datos desde Dexie (`loadAllData`).
 *  3. Hidrata el store de Zustand (`useWorkspaceStore.getState().hydrate(...)`).
 *
 * Devuelve `hydrated`, que la UI usa para mostrar un loader hasta que esté todo
 * listo (evita parpadeos de datos vacíos).
 */
export function useHydration() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // 0. Intentar cargar desde Electron (Documentos\Isekaiser) o plugin local en disco
        let diskData: HydrationData | null = null;
        try {
          if (typeof window !== 'undefined' && window.isekaiserDesktop?.readWorkspace) {
            const electronData = (await window.isekaiserDesktop.readWorkspace()) as HydrationData | null;
            if (electronData && Array.isArray(electronData.projects) && electronData.projects.length > 0) {
              diskData = electronData;
            }
          } else {
            const res = await fetch('/api/storage/workspace');
            if (res.ok) {
              const json = await res.json();
              if (json && Array.isArray(json.projects) && json.projects.length > 0) {
                diskData = json;
              }
            }
          }
        } catch {
          // Dev server plugin or desktop bridge not reachable
        }

        // 1. Sembrar Dexie con datos del disco o mockData si IndexedDB está vacía
        await seedIfEmpty({
          projects: diskData?.projects ?? INITIAL_PROJECTS,
          entities: diskData?.entities ?? INITIAL_ENTITIES,
          relationships: diskData?.relationships ?? INITIAL_RELATIONSHIPS,
          graphNodes: diskData?.graphNodes ?? INITIAL_GRAPH_NODES,
          stickyNotes: diskData?.stickyNotes ?? INITIAL_STICKY_NOTES,
          plotlines: diskData?.plotlines ?? INITIAL_PLOTLINES,
          matrixEvents: diskData?.matrixEvents ?? INITIAL_MATRIX_EVENTS,
        });

        // 2. Cargar todos los datos desde Dexie
        const all = await loadAllData();

        // 3. Hidratar el store de Zustand
        if (!cancelled) {
          const data: HydrationData = {
            projects: all.projects.length > 0 ? all.projects : (diskData?.projects ?? INITIAL_PROJECTS),
            entities: all.entities.length > 0 ? all.entities : (diskData?.entities ?? INITIAL_ENTITIES),
            relationships: all.relationships.length > 0 ? all.relationships : (diskData?.relationships ?? INITIAL_RELATIONSHIPS),
            graphNodes: all.graphNodes.length > 0 ? all.graphNodes : (diskData?.graphNodes ?? INITIAL_GRAPH_NODES),
            stickyNotes: all.stickyNotes.length > 0 ? all.stickyNotes : (diskData?.stickyNotes ?? INITIAL_STICKY_NOTES),
            plotlines: all.plotlines.length > 0 ? all.plotlines : (diskData?.plotlines ?? INITIAL_PLOTLINES),
            matrixEvents: all.matrixEvents.length > 0 ? all.matrixEvents : (diskData?.matrixEvents ?? INITIAL_MATRIX_EVENTS),
          };
          useWorkspaceStore.getState().hydrate(data);
          setHydrated(true);
        }
      } catch (err) {
        console.error('[isekaiser] Falló la hidratación de datos:', err);
        if (!cancelled) setHydrated(true); // liberar loader incluso en error
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return hydrated;
}