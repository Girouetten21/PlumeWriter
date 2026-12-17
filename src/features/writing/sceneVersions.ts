import type { Block } from '../../types';
import { blocksToText, countWords } from './blocks';

export interface SceneVersion {
  id: string;
  sceneId: string;
  label: string;
  createdAt: string;
  wordCount: number;
  content: string;
  blocks: Block[];
}

export interface DiffLine {
  type: 'equal' | 'added' | 'removed';
  text: string;
}

export interface DiffSummary {
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
}

const MAX_VERSIONS_PER_SCENE = 30;
const STORAGE_KEY_PREFIX = 'isekaiser.sceneVersions.';

function getStorageKey(projectId: string, sceneId: string): string {
  return `${STORAGE_KEY_PREFIX}${projectId}.${sceneId}`;
}

function getSafeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function getSceneVersions(projectId: string, sceneId: string): SceneVersion[] {
  if (!projectId || !sceneId) return [];
  const storage = getSafeStorage();
  if (!storage) return [];

  try {
    const raw = storage.getItem(getStorageKey(projectId, sceneId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSceneVersion(
  projectId: string,
  sceneId: string,
  blocks: Block[],
  label?: string
): SceneVersion {
  const clonedBlocks: Block[] = blocks.map((b) => ({ ...b }));
  const content = blocksToText(clonedBlocks);
  const wordCount = countWords(clonedBlocks);
  const existing = getSceneVersions(projectId, sceneId);

  const now = new Date();
  const defaultLabel = `Versión ${existing.length + 1} (${now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })})`;

  const newVersion: SceneVersion = {
    id: `sv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sceneId,
    label: label?.trim() || defaultLabel,
    createdAt: now.toISOString(),
    wordCount,
    content,
    blocks: clonedBlocks,
  };

  const next = [newVersion, ...existing].slice(0, MAX_VERSIONS_PER_SCENE);
  const storage = getSafeStorage();
  if (storage && projectId && sceneId) {
    try {
      storage.setItem(getStorageKey(projectId, sceneId), JSON.stringify(next));
    } catch (err) {
      console.warn('No se pudo guardar la versión de escena en localStorage:', err);
    }
  }

  return newVersion;
}

export function deleteSceneVersion(
  projectId: string,
  sceneId: string,
  versionId: string
): SceneVersion[] {
  const existing = getSceneVersions(projectId, sceneId);
  const next = existing.filter((v) => v.id !== versionId);
  const storage = getSafeStorage();
  if (storage && projectId && sceneId) {
    try {
      storage.setItem(getStorageKey(projectId, sceneId), JSON.stringify(next));
    } catch {
      // ignorar
    }
  }
  return next;
}

/**
 * Calcula un diff párrafo a párrafo entre el texto guardado (`oldText`)
 * y el texto actual (`newText`) usando LCS con respaldo lineal si hay demasiadas líneas.
 */
export function computeParagraphDiff(oldText: string, newText: string): DiffSummary {
  const oldLines = oldText
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);
  const newLines = newText
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);

  const m = oldLines.length;
  const n = newLines.length;

  // Fallback rápido si el documento supera 400 párrafos para mantener O(m+n)
  if (m > 400 || n > 400) {
    const newSet = new Set(newLines);
    const oldSet = new Set(oldLines);
    const lines: DiffLine[] = [];
    for (const l of oldLines) {
      lines.push({ type: newSet.has(l) ? 'equal' : 'removed', text: l });
    }
    for (const l of newLines) {
      if (!oldSet.has(l)) {
        lines.push({ type: 'added', text: l });
      }
    }
    return {
      lines,
      addedCount: lines.filter((l) => l.type === 'added').length,
      removedCount: lines.filter((l) => l.type === 'removed').length,
      unchangedCount: lines.filter((l) => l.type === 'equal').length,
    };
  }

  // LCS estándar
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (oldLines[i] === newLines[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      lines.push({ type: 'equal', text: oldLines[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: 'removed', text: oldLines[i] });
      i++;
    } else {
      lines.push({ type: 'added', text: newLines[j] });
      j++;
    }
  }
  while (i < m) {
    lines.push({ type: 'removed', text: oldLines[i] });
    i++;
  }
  while (j < n) {
    lines.push({ type: 'added', text: newLines[j] });
    j++;
  }

  return {
    lines,
    addedCount: lines.filter((l) => l.type === 'added').length,
    removedCount: lines.filter((l) => l.type === 'removed').length,
    unchangedCount: lines.filter((l) => l.type === 'equal').length,
  };
}
