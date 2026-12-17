import { createSnapshot, listSnapshots, restoreSnapshot, deleteSnapshot, type Snapshot, type AllData } from '../db/db';
import { useWorkspaceStore } from '../stores/useWorkspaceStore';

/**
 * SERVICIO DE INSTANTÁNEAS AUTOMÁTICAS Y GESTIÓN DE SNAPSHOTS — Isekaiser
 * =============================================================================
 * - Intervalo por defecto: 30 minutos (1800000 ms).
 * - Monitorea cambios antes de guardar para no duplicar snapshots estáticos.
 * - Almacenamiento seguro en IndexedDB con rotación automática (hasta 12 puntos).
 */

const DEFAULT_AUTO_SNAPSHOT_INTERVAL_MS = 30 * 60 * 1000; // 30 minutos

let autoSnapshotTimer: ReturnType<typeof setInterval> | null = null;
let lastSnapshotHash = '';

/** Genera una firma hash rápida del contenido actual para evitar snapshots idénticos */
function generateDataHash(data: AllData): string {
  const pCount = data.projects?.length || 0;
  const pWords = data.projects?.reduce((acc, p) => acc + (p.totalWords || 0), 0) || 0;
  const eCount = data.entities?.length || 0;
  const rCount = data.relationships?.length || 0;
  const nCount = data.graphNodes?.length || 0;
  const sCount = data.stickyNotes?.length || 0;
  const plCount = data.plotlines?.length || 0;
  const mCount = data.matrixEvents?.length || 0;
  return `${pCount}-${pWords}-${eCount}-${rCount}-${nCount}-${sCount}-${plCount}-${mCount}`;
}

/** Ejecuta un snapshot automático si ha habido cambios */
export async function performAutoSnapshot(): Promise<Snapshot | null> {
  const store = useWorkspaceStore.getState();
  if (!store.hydrated || store.projects.length === 0) {
    return null;
  }

  const currentData: AllData = {
    projects: store.projects,
    entities: store.entities,
    relationships: store.relationships,
    graphNodes: store.graphNodes,
    stickyNotes: store.stickyNotes,
    plotlines: store.plotlines,
    matrixEvents: store.matrixEvents,
  };

  const hash = generateDataHash(currentData);
  if (hash === lastSnapshotHash) {
    return null; // No hay cambios significativos
  }

  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const label = `Instantánea periódica (${timeStr})`;
  const snapshot = await createSnapshot(label);
  lastSnapshotHash = hash;
  return snapshot;
}

/** Inicia el temporizador de instantáneas periódicas */
export function startAutoSnapshotService(intervalMs = DEFAULT_AUTO_SNAPSHOT_INTERVAL_MS): void {
  if (autoSnapshotTimer) {
    clearInterval(autoSnapshotTimer);
  }

  autoSnapshotTimer = setInterval(async () => {
    try {
      await performAutoSnapshot();
    } catch (err) {
      console.warn('Fallo al ejecutar instantánea automática periódica:', err);
    }
  }, intervalMs);
}

/** Detiene el temporizador */
export function stopAutoSnapshotService(): void {
  if (autoSnapshotTimer) {
    clearInterval(autoSnapshotTimer);
    autoSnapshotTimer = null;
  }
}

/** Crea una instantánea manual con etiqueta personalizada */
export async function createManualSnapshot(label?: string): Promise<Snapshot> {
  const finalLabel = label?.trim() || `Instantánea manual (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
  const snapshot = await createSnapshot(finalLabel);
  // Actualizar hash
  const store = useWorkspaceStore.getState();
  lastSnapshotHash = generateDataHash({
    projects: store.projects,
    entities: store.entities,
    relationships: store.relationships,
    graphNodes: store.graphNodes,
    stickyNotes: store.stickyNotes,
    plotlines: store.plotlines,
    matrixEvents: store.matrixEvents,
  });
  return snapshot;
}

/** Obtiene la lista ordenada de snapshots en IndexedDB */
export async function getSnapshotsList(): Promise<Snapshot[]> {
  return listSnapshots();
}

/** Restaura la base de datos a un snapshot específico */
export async function restoreSnapshotPoint(snapshot: Snapshot): Promise<AllData> {
  const restoredData = await restoreSnapshot(snapshot);
  // Actualizar el estado en memoria de Zustand
  await useWorkspaceStore.getState().restoreFromBackupData(restoredData);
  return restoredData;
}

/** Elimina un snapshot de IndexedDB */
export async function deleteSnapshotPoint(id: string): Promise<void> {
  await deleteSnapshot(id);
}
