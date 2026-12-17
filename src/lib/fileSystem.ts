import type { AllData } from '../db/db';
import type { Project, Entity, GraphNode, StickyNote, Plotline, MatrixEvent } from '../types';

/**
 * FILE SYSTEM ACCESS API & EXPORT / IMPORT ENGINE — Isekaiser
 * ============================================================================
 * Soporte dual:
 *  - File System Access API nativa (Chrome/Edge): `showSaveFilePicker` y `showDirectoryPicker`.
 *  - Fallback universal (Firefox/Safari/Brave): Descarga directa vía Blob y selector <input type="file">.
 */

// ---------------------------------------------------------------------------
// Detección de soporte
// ---------------------------------------------------------------------------
export function isFileSystemDirectorySupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export function isFileSystemSaveFileSupported(): boolean {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window;
}

// ---------------------------------------------------------------------------
// Helper universal para guardar archivo JSON con File System API o Blob
// ---------------------------------------------------------------------------
export async function saveJsonWithPicker(
  data: unknown,
  suggestedName: string,
  description = 'Archivo JSON de Isekaiser'
): Promise<boolean> {
  const json = JSON.stringify(data, null, 2);

  // 1. Intentar File System Access API nativa si está disponible
  if (isFileSystemSaveFileSupported()) {
    try {
      const handle = await (
        window as unknown as {
          showSaveFilePicker: (opts: {
            suggestedName: string;
            types: { description: string; accept: Record<string, string[]> }[];
          }) => Promise<FileSystemFileHandle>;
        }
      ).showSaveFilePicker({
        suggestedName,
        types: [
          {
            description,
            accept: { 'application/json': ['.json'] },
          },
        ],
      });

      const writable = await handle.createWritable();
      await writable.write(json);
      await writable.close();
      return true;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        // El usuario canceló la ventana de guardado
        return false;
      }
      console.warn('[Isekaiser] File System save falló, usando fallback de descarga directa', err);
    }
  }

  // 2. Fallback universal con Blob URL
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

// ---------------------------------------------------------------------------
// Exportación de Base de Datos Completa
// ---------------------------------------------------------------------------

/** Exporta todos los datos de la base de datos a un archivo .json único */
export async function exportToJsonFile(data: AllData): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const filename = `isekaiser-backup-${today}.json`;
  return saveJsonWithPicker(data, filename, 'Respaldo Completo de Isekaiser');
}

/** Escribe la estructura completa en una carpeta real del disco */
export async function exportToFolder(
  data: AllData,
  options?: { onProgress?: (msg: string) => void }
): Promise<void> {
  if (!isFileSystemDirectorySupported()) {
    throw new Error(
      'El selector de carpetas no está disponible en este navegador. Usa "Exportar archivo JSON" en su lugar.'
    );
  }

  const root = await (
    window as unknown as {
      showDirectoryPicker: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
    }
  ).showDirectoryPicker({ mode: 'readwrite' });

  options?.onProgress?.('Creando estructura de carpetas…');

  // Escritura de la BD completa como `isekaiser-full.json`
  const json = JSON.stringify(data, null, 2);
  const mainFile = await root.getFileHandle('isekaiser-full.json', { create: true });
  const writable = await mainFile.createWritable();
  await writable.write(json);
  await writable.close();

  // Guardar cada proyecto como archivo individual
  options?.onProgress?.('Escribiendo manuscritos…');
  for (const project of data.projects) {
    const projDir = await root.getDirectoryHandle(`scenes/${project.id}`, { create: true });
    const projectFile = await projDir.getFileHandle(`${project.id}.json`, { create: true });
    const pw = await projectFile.createWritable();
    await pw.write(JSON.stringify(project, null, 2));
    await pw.close();
  }

  // Archivo de metadatos
  const metaFile = await root.getFileHandle('isekaiser-meta.json', { create: true });
  const mw = await metaFile.createWritable();
  await mw.write(
    JSON.stringify(
      { app: 'isekaiser', version: 1, exportedAt: new Date().toISOString() },
      null,
      2
    )
  );
  await mw.close();

  options?.onProgress?.('¡Exportación completada!');
}

// ---------------------------------------------------------------------------
// Exportaciones Individuales por Módulo
// ---------------------------------------------------------------------------

/** Exporta un proyecto individual con sus actos, capítulos y escenas */
export async function exportProjectToJson(project: Project): Promise<boolean> {
  const safeTitle = (project.title || 'proyecto').toLowerCase().replace(/[^a-z0-9]/gi, '_');
  const filename = `project-${safeTitle}.json`;
  return saveJsonWithPicker(project, filename, 'Proyecto Isekaiser');
}

/** Exporta la lista de entidades del Codex */
export async function exportEntitiesToJson(entities: Entity[], projectTitle = 'codex'): Promise<boolean> {
  const safeTitle = projectTitle.toLowerCase().replace(/[^a-z0-9]/gi, '_');
  const filename = `entities-${safeTitle}.json`;
  return saveJsonWithPicker(entities, filename, 'Entidades del Codex');
}

/** Exporta los nodos del grafo y notas adhesivas */
export async function exportGraphToJson(
  nodes: GraphNode[],
  stickyNotes: StickyNote[],
  projectTitle = 'grafo'
): Promise<boolean> {
  const safeTitle = projectTitle.toLowerCase().replace(/[^a-z0-9]/gi, '_');
  const filename = `graph-${safeTitle}.json`;
  return saveJsonWithPicker({ graphNodes: nodes, stickyNotes }, filename, 'Grafo y Lienzo');
}

/** Exporta las líneas de trama y eventos de la matriz */
export async function exportTimelineToJson(
  plotlines: Plotline[],
  matrixEvents: MatrixEvent[],
  projectTitle = 'timeline'
): Promise<boolean> {
  const safeTitle = projectTitle.toLowerCase().replace(/[^a-z0-9]/gi, '_');
  const filename = `timeline-${safeTitle}.json`;
  return saveJsonWithPicker({ plotlines, matrixEvents }, filename, 'Línea de Tiempo Matriz');
}

// ---------------------------------------------------------------------------
// Importación y Validación de Respaldos
// ---------------------------------------------------------------------------

/** Lee y valida un archivo .json subido por el usuario */
export async function importFromJsonFile(file: File): Promise<AllData> {
  const text = await file.text();
  let parsed: Partial<AllData>;
  try {
    parsed = JSON.parse(text) as Partial<AllData>;
  } catch {
    throw new Error('El archivo no contiene un JSON válido.');
  }

  // Si es un archivo de backup completo
  if (!Array.isArray(parsed.projects)) {
    throw new Error('El archivo no tiene el formato de respaldo de Isekaiser (falta la colección de proyectos).');
  }

  // Normalizar colecciones para asegurar compatibilidad total
  const validatedData: AllData = {
    projects: parsed.projects || [],
    entities: Array.isArray(parsed.entities) ? parsed.entities : [],
    relationships: Array.isArray(parsed.relationships) ? parsed.relationships : [],
    graphNodes: Array.isArray(parsed.graphNodes) ? parsed.graphNodes : [],
    stickyNotes: Array.isArray(parsed.stickyNotes) ? parsed.stickyNotes : [],
    plotlines: Array.isArray(parsed.plotlines) ? parsed.plotlines : [],
    matrixEvents: Array.isArray(parsed.matrixEvents) ? parsed.matrixEvents : [],
  };

  return validatedData;
}

/** Lee el JSON completo dentro de una carpeta elegida */
export async function importFromFolder(): Promise<AllData> {
  if (!isFileSystemDirectorySupported()) {
    throw new Error('El selector de carpetas no está disponible en este navegador.');
  }
  const root = await (
    window as unknown as {
      showDirectoryPicker: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
    }
  ).showDirectoryPicker();
  const fh = await root.getFileHandle('isekaiser-full.json');
  const file = await fh.getFile();
  return importFromJsonFile(file);
}