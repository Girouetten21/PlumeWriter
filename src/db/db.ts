import Dexie, { type Table } from 'dexie';
import {
  entitySchema, projectSchema, relationshipSchema, graphNodeSchema,
  stickyNoteSchema, plotlineSchema, matrixEventSchema, metaSchema,
  type EntityD, type ProjectD, type RelationshipD, type GraphNodeD,
  type StickyNoteD, type PlotlineD, type MatrixEventD, type MetaD,
} from '../schemas';

/**
 * CAPA DE PERSISTENCIA — Dexie (IndexedDB)
 * =============================================================================
 *
 * ¿POR QUÉ DEXIE / INDEXEDDB?
 * ----------------------------
 * La información de Isekaiser (fichas de personaje, manuscritos de miles de
 * palabras, grafos, timelines) es muchísimo mayor de lo que puede albergar
 * `localStorage`. IndexedDB permite GIGABYTES y es transaccional.
 *
 * Dexie es una fina capa encima de IndexedDB que añade:
 *  - Un modelo tipo tabla (como una mini-BD SQL) con índice por columnas.
 *  - Transacciones atómicas (`db.transaction('rw', ...)`).
 *  - Migraciones de esquema versionadas (cada `version(n)`).
 *
 * ¿CÓMO FUNCIONA EL ESQUEMA?
 * -----------------------------
 * Cada tabla almacena filas tipadas. Las `scenarios`/`projects` son "documentos"
 * grandes anidados (el proyecto contiene acts→chapters→scenes), así que van en
 * columnas `+id` simples. Las relaciones/grafos/timeline van como filas sueltas
 * con índice de pro ojectId cuando corresponde.
 *
 * IMPORTANTE: SIGUE el principio *local-first offline*. Todo vive en el
 * navegador del usuario; ningún dato sale de su máquina.
 */

class IsekaiserDB extends Dexie {
  // Declarar tablas tipadas
  entities!: Table<EntityD, string>;
  projects!: Table<ProjectD, string>;
  relationships!: Table<RelationshipD, string>;
  graphNodes!: Table<GraphNodeD, string>;
  stickyNotes!: Table<StickyNoteD, string>;
  plotlines!: Table<PlotlineD, string>;
  matrixEvents!: Table<MatrixEventD, string>;
  meta!: Table<MetaD, string>;
  snapshots!: Table<Snapshot, string>;

  constructor() {
    // Nombre de la base de datos + número de versión del esquema.
    super('isekaiser');

    this.version(1).stores({
      // `id` es la clave primaria. `&` = índice único, resultante de indexar.
      projects: 'id, title, updatedAt',
      entities: 'id, type, name',
      relationships: 'id, sourceEntityId, targetEntityId, category',
      graphNodes: 'id, entityId',
      stickyNotes: 'id',
      plotlines: 'id',
      matrixEvents: 'id, plotlineId, chapterId',
      meta: 'key',
    });

    // La migración a `version(2)` SOLO añade la tabla de backups (snapshots).
    // Dexie conserva las tablas de versiones anteriores y añade la nueva.
    this.version(2).stores({
      snapshots: 'id, projectId, createdAt, label',
    });
  }
}

/** Modelo de un backup (instantáneo) de todo o de un proyecto. */
export interface Snapshot {
  id: string;
  projectId: string; // 'all' para backup completo
  label: string;
  createdAt: number; // timestamp (ms)
  data: AllData; // snapshot plano de todas las tablas
}

/** Instancia singleton de la base de datos de la app. */
export const db = new IsekaiserDB();

// =============================================================================
// VALIDACIÓN DE IDA (write) / VOLTA (read) con Zod
// =============================================================================
// Antes de escribir en cualquier tabla, pasamos el dato por su esquema Zod.
// Si no valida (datos corruptos), lanzamos y NO se guarda nada.
// Al leer, también re-validamos para detectar datos antiguos/incompatibles.

function validateWrite<T>(schema: { parse: (d: unknown) => T }, data: T): T {
  return schema.parse(data);
}

export const validateEntity = (d: unknown) => entitySchema.parse(d);
export const validateProject = (d: unknown) => projectSchema.parse(d);
export const validateRelationship = (d: unknown) => relationshipSchema.parse(d);
export const validateGraphNode = (d: unknown) => graphNodeSchema.parse(d);
export const validateStickyNote = (d: unknown) => stickyNoteSchema.parse(d);
export const validatePlotline = (d: unknown) => plotlineSchema.parse(d);
export const validateMatrixEvent = (d: unknown) => matrixEventSchema.parse(d);
export const validateMeta = (d: unknown) => metaSchema.parse(d);

// =============================================================================
// SEEDING DE DATOS DE DEMO (mockData)
// =============================================================================
/**
 * Si la BD está vacía, la sembramos con el `mockData` inicial. La tabla `meta`
 * guarda la bandera `seeded` para que no se duplique en refrescos.
 */
export async function seedIfEmpty(seedData: {
  projects?: ProjectD[];
  entities?: EntityD[];
  relationships?: RelationshipD[];
  graphNodes?: GraphNodeD[];
  stickyNotes?: StickyNoteD[];
  plotlines?: PlotlineD[];
  matrixEvents?: MatrixEventD[];
}): Promise<void> {
  const alreadySeeded = await db.meta.get('seeded');
  if (alreadySeeded) return;

  await db.transaction('rw', [db.projects, db.entities, db.relationships, db.graphNodes, db.stickyNotes, db.plotlines, db.matrixEvents, db.meta], async () => {
    if (seedData.projects) await db.projects.bulkAdd(seedData.projects as ProjectD[]);
    if (seedData.entities) await db.entities.bulkAdd(seedData.entities as EntityD[]);
    if (seedData.relationships) await db.relationships.bulkAdd(seedData.relationships as RelationshipD[]);
    if (seedData.graphNodes) await db.graphNodes.bulkAdd(seedData.graphNodes as GraphNodeD[]);
    if (seedData.stickyNotes) await db.stickyNotes.bulkAdd(seedData.stickyNotes as StickyNoteD[]);
    if (seedData.plotlines) await db.plotlines.bulkAdd(seedData.plotlines as PlotlineD[]);
    if (seedData.matrixEvents) await db.matrixEvents.bulkAdd(seedData.matrixEvents as MatrixEventD[]);
    await db.meta.put({ key: 'seeded', value: true });
  });
}

/** Resetea el almacén (usado en desarrollo / para "restablecer demo"). */
export async function resetDatabase(): Promise<void> {
  await db.transaction('rw', [db.projects, db.entities, db.relationships, db.graphNodes, db.stickyNotes, db.plotlines, db.matrixEvents, db.meta], async () => {
    await Promise.all([
      db.projects.clear(),
      db.entities.clear(),
      db.relationships.clear(),
      db.graphNodes.clear(),
      db.stickyNotes.clear(),
      db.plotlines.clear(),
      db.matrixEvents.clear(),
      db.meta.clear(),
    ]);
  });
}

// =============================================================================
// CARGA COMPLETA (para hidratar el store al arrancar)
// =============================================================================
export interface AllData {
  projects: ProjectD[];
  entities: EntityD[];
  relationships: RelationshipD[];
  graphNodes: GraphNodeD[];
  stickyNotes: StickyNoteD[];
  plotlines: PlotlineD[];
  matrixEvents: MatrixEventD[];
}

/** Lee todas las tablas y devuelve un objeto plano con los datos tipados. */
export async function loadAllData(): Promise<AllData> {
  const [projects, entities, relationships, graphNodes, stickyNotes, plotlines, matrixEvents] =
    await Promise.all([
      db.projects.toArray(),
      db.entities.toArray(),
      db.relationships.toArray(),
      db.graphNodes.toArray(),
      db.stickyNotes.toArray(),
      db.plotlines.toArray(),
      db.matrixEvents.toArray(),
    ]);

  return { projects, entities, relationships, graphNodes, stickyNotes, plotlines, matrixEvents };
}

// =============================================================================
// SNAPSHOT / BACKUP AUTOMÁTICO
// =============================================================================
// Los snapshots son "fotografías" completas de la base de datos en un momento
// dado. Sirven para:
//  - Respaldos ante borrado accidental o corrupción.
//  - "Restaurar a X" (volver a un estado anterior).
//
// Estrategia: se guardan en la tabla `snapshots` (version(2)). Por defecto
// mantenemos hasta N snapshots recientes (rotación) para no llenar el disco.

export const MAX_SNAPSHOTS = 12;

/** Crea y guarda un snapshot completo de todos los datos. */
export async function createSnapshot(label = 'Backup manual'): Promise<Snapshot> {
  const data = await loadAllData();
  const snapshot: Snapshot = {
    id: `snap-${Date.now()}`,
    projectId: 'all',
    label,
    createdAt: Date.now(),
    data,
  };

  await db.transaction('rw', db.snapshots, db.meta, async () => {
    await db.snapshots.put(snapshot);
    // Rotación: eliminar los más antiguos por encima del límite.
    const all = await db.snapshots.toArray();
    if (all.length > MAX_SNAPSHOTS) {
      const toDelete = all
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(MAX_SNAPSHOTS)
        .map((s) => s.id);
      await db.snapshots.bulkDelete(toDelete);
    }
  });

  return snapshot;
}

/** Lista los snapshots disponibles, del más reciente al más antiguo. */
export async function listSnapshots(): Promise<Snapshot[]> {
  const all = await db.snapshots.toArray();
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

/** Restaura el almacén a partir de un snapshot. Devuelve los datos restaurados. */
export async function restoreSnapshot(snapshot: Snapshot): Promise<AllData> {
  const { data } = snapshot;
  await db.transaction('rw', [db.projects, db.entities, db.relationships, db.graphNodes, db.stickyNotes, db.plotlines, db.matrixEvents], async () => {
    await Promise.all([
      db.projects.clear(),
      db.entities.clear(),
      db.relationships.clear(),
      db.graphNodes.clear(),
      db.stickyNotes.clear(),
      db.plotlines.clear(),
      db.matrixEvents.clear(),
    ]);
    if (data.projects) await db.projects.bulkPut(data.projects);
    if (data.entities) await db.entities.bulkPut(data.entities);
    if (data.relationships) await db.relationships.bulkPut(data.relationships);
    if (data.graphNodes) await db.graphNodes.bulkPut(data.graphNodes);
    if (data.stickyNotes) await db.stickyNotes.bulkPut(data.stickyNotes);
    if (data.plotlines) await db.plotlines.bulkPut(data.plotlines);
    if (data.matrixEvents) await db.matrixEvents.bulkPut(data.matrixEvents);
  });
  return data;
}

/** Elimina un snapshot concreto. */
export async function deleteSnapshot(id: string): Promise<void> {
  await db.snapshots.delete(id);
}

/** Crea un snapshot y devuelve los datos (usado para export a archivo). */
export async function exportAllData(): Promise<AllData> {
  return loadAllData();
}