import type { AllData } from '../db/db';
import { createZipArchive, type ZipFileEntry } from './zipWriter';
import { isFileSystemSaveFileSupported } from './fileSystem';

/**
 * EXPORTADOR DE PAQUETE ZIP PORTABLE — Isekaiser
 * =============================================================================
 * Empaqueta:
 *  1. `isekaiser-backup.json` (Base de datos completa con los 7 modelos)
 *  2. `README.txt` (Instrucciones, versión, fecha y metadatos)
 *  3. `images/` (Avatares del Codex y portadas de proyectos)
 */

function base64ToUint8Array(base64: string): Uint8Array | null {
  try {
    const cleanBase64 = base64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const binaryString = atob(cleanBase64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function getImageExtension(dataUrl: string): string {
  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,/);
  if (!match) return 'png';
  const ext = match[1].toLowerCase();
  if (ext === 'jpeg') return 'jpg';
  if (ext === 'svg+xml') return 'svg';
  return ext;
}

export async function exportPortableZipArchive(
  data: AllData,
  projectTitle = 'isekaier-proyect'
): Promise<boolean> {
  const zipEntries: ZipFileEntry[] = [];
  const now = new Date();

  // 1. JSON Principal del Respaldo
  const jsonContent = JSON.stringify(
    {
      version: '1.0',
      generator: 'Plume Writer Studio',
      exportDate: now.toISOString(),
      ...data,
    },
    null,
    2
  );

  zipEntries.push({
    name: 'plume-writer-backup.json',
    data: jsonContent,
    lastModified: now,
  });

  // 2. README.txt descriptivo
  const readmeContent = `================================================================================
PLUME WRITER — PORTABLE BACKUP PACKAGE (.ZIP)
================================================================================
Generated Date : ${now.toLocaleString()}
Format Version : 1.0

PACKAGE CONTENTS:
- plume-writer-backup.json : Complete workspace database in standard JSON format.
  • Projects        : ${data.projects?.length || 0}
  • Codex Entities  : ${data.entities?.length || 0}
  • Relationships   : ${data.relationships?.length || 0}
  • Graph Nodes     : ${data.graphNodes?.length || 0}
  • Sticky Notes    : ${data.stickyNotes?.length || 0}
  • Plotlines       : ${data.plotlines?.length || 0}
  • Matrix Events   : ${data.matrixEvents?.length || 0}

- images/                  : Graphic assets (embedded avatars & covers).

HOW TO RESTORE IN PLUME WRITER:
1. Open Plume Writer on your computer or browser.
2. Click the Database icon in the TopBar.
3. Select "Restore backup (.json)...".
4. Choose 'plume-writer-backup.json' extracted from this ZIP archive
   to restore your entire workspace.
================================================================================
`;

  zipEntries.push({
    name: 'README.txt',
    data: readmeContent,
    lastModified: now,
  });

  // 3. Procesar y empaquetar imágenes (avatares y portadas)
  let imageCounter = 0;

  // Portadas de proyectos
  if (data.projects) {
    for (const proj of data.projects) {
      if (proj.coverImage && proj.coverImage.startsWith('data:image/')) {
        const bytes = base64ToUint8Array(proj.coverImage);
        if (bytes) {
          const ext = getImageExtension(proj.coverImage);
          zipEntries.push({
            name: `images/project-${proj.id}-cover.${ext}`,
            data: bytes,
            lastModified: now,
          });
          imageCounter++;
        }
      }
    }
  }

  // Avatares de entidades del Codex
  if (data.entities) {
    for (const ent of data.entities) {
      if (ent.avatar && ent.avatar.startsWith('data:image/')) {
        const bytes = base64ToUint8Array(ent.avatar);
        if (bytes) {
          const ext = getImageExtension(ent.avatar);
          zipEntries.push({
            name: `images/entity-${ent.id}-avatar.${ext}`,
            data: bytes,
            lastModified: now,
          });
          imageCounter++;
        }
      }
    }
  }

  // 4. Crear el archivo ZIP Blob
  const zipBlob = await createZipArchive(zipEntries);

  // 5. Descargar o Guardar vía File System Access API
  const safeTitle = projectTitle.toLowerCase().replace(/[^a-z0-9]/gi, '_');
  const dateStr = now.toISOString().slice(0, 10);
  const suggestedFilename = `${safeTitle}-portable-${dateStr}.zip`;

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
        suggestedName: suggestedFilename,
        types: [
          {
            description: 'Archivo Comprimido ZIP Portable',
            accept: { 'application/zip': ['.zip'] },
          },
        ],
      });

      const writable = await handle.createWritable();
      await writable.write(zipBlob);
      await writable.close();
      return true;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return false;
      }
      // Si falla el selector nativo, usar fallback
    }
  }

  // Fallback universal mediante descarga de Blob
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}
