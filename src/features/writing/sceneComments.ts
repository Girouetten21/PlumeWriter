export type CommentCategory = 'continuity' | 'pacing' | 'style' | 'lore' | 'general';

export type CommentFilter = 'pending' | 'resolved' | 'all';

export interface SceneComment {
  id: string;
  sceneId: string;
  blockId?: string;
  blockIds?: string[];
  quotedText: string;
  body: string;
  category: CommentCategory;
  resolved: boolean;
  createdAt: number;
  resolvedAt?: number;
}

export interface CreateSceneCommentInput {
  sceneId: string;
  blockId?: string;
  blockIds?: string[];
  quotedText?: string;
  body: string;
  category?: CommentCategory;
}

const MAX_QUOTED_TEXT_LENGTH = 2000;
const STORAGE_PREFIX = 'isekaiser.sceneComments';

// Fallback en memoria para entornos sin localStorage (por ejemplo Node en pruebas unitarias)
const memoryFallbackStore = new Map<string, SceneComment[]>();

export function buildSceneCommentsStorageKey(projectId: string, sceneId: string): string {
  return `${STORAGE_PREFIX}.${projectId}.${sceneId}`;
}

export function normalizeQuotedText(raw?: string): string {
  if (!raw) return '';
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= MAX_QUOTED_TEXT_LENGTH) return collapsed;
  return `${collapsed.slice(0, MAX_QUOTED_TEXT_LENGTH - 1).trimEnd()}…`;
}

export function createSceneComment(input: CreateSceneCommentInput): SceneComment {
  const trimmedBody = input.body.trim();
  if (!trimmedBody) {
    throw new Error('Comment body cannot be empty.');
  }

  const now = Date.now();
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `cmt-${crypto.randomUUID()}`
      : `cmt-${now}-${Math.random().toString(36).slice(2, 8)}`;

  const normalizedBlockIds =
    input.blockIds && input.blockIds.length > 0
      ? Array.from(new Set(input.blockIds.filter(Boolean)))
      : input.blockId
        ? [input.blockId]
        : undefined;

  return {
    id,
    sceneId: input.sceneId,
    blockId: input.blockId || normalizedBlockIds?.[0] || undefined,
    blockIds: normalizedBlockIds,
    quotedText: normalizeQuotedText(input.quotedText),
    body: trimmedBody,
    category: input.category ?? 'general',
    resolved: false,
    createdAt: now,
  };
}

function readCommentsList(key: string): SceneComment[] {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SceneComment[]) : [];
    } catch {
      return [];
    }
  }
  return memoryFallbackStore.get(key) ? [...(memoryFallbackStore.get(key) as SceneComment[])] : [];
}

function writeCommentsList(key: string, comments: SceneComment[]): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, JSON.stringify(comments));
      return;
    } catch {
      // Silenciar fallo de cuota en localStorage para no romper la sesión de escritura
      return;
    }
  }
  memoryFallbackStore.set(key, [...comments]);
}

export function getSceneComments(projectId: string, sceneId: string): SceneComment[] {
  if (!projectId || !sceneId) return [];
  const key = buildSceneCommentsStorageKey(projectId, sceneId);
  return readCommentsList(key).sort((a, b) => {
    if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
    return b.createdAt - a.createdAt;
  });
}

export function addSceneComment(
  projectId: string,
  sceneId: string,
  input: Omit<CreateSceneCommentInput, 'sceneId'>,
): SceneComment[] {
  if (!projectId || !sceneId) return [];
  const key = buildSceneCommentsStorageKey(projectId, sceneId);
  const existing = readCommentsList(key);
  const comment = createSceneComment({ ...input, sceneId });
  const next = [comment, ...existing];
  writeCommentsList(key, next);
  return getSceneComments(projectId, sceneId);
}

export function toggleSceneCommentResolved(
  projectId: string,
  sceneId: string,
  commentId: string,
): SceneComment[] {
  if (!projectId || !sceneId) return [];
  const key = buildSceneCommentsStorageKey(projectId, sceneId);
  const existing = readCommentsList(key);
  const now = Date.now();
  const next = existing.map((item) => {
    if (item.id !== commentId) return item;
    const resolved = !item.resolved;
    return {
      ...item,
      resolved,
      resolvedAt: resolved ? now : undefined,
    };
  });
  writeCommentsList(key, next);
  return getSceneComments(projectId, sceneId);
}

export function deleteSceneComment(
  projectId: string,
  sceneId: string,
  commentId: string,
): SceneComment[] {
  if (!projectId || !sceneId) return [];
  const key = buildSceneCommentsStorageKey(projectId, sceneId);
  const existing = readCommentsList(key);
  const next = existing.filter((item) => item.id !== commentId);
  writeCommentsList(key, next);
  return getSceneComments(projectId, sceneId);
}

export function filterSceneComments(
  comments: SceneComment[],
  filter: CommentFilter,
): SceneComment[] {
  if (filter === 'pending') return comments.filter((c) => !c.resolved);
  if (filter === 'resolved') return comments.filter((c) => c.resolved);
  return comments;
}

export function clearMemorySceneCommentsForTest(projectId: string, sceneId: string): void {
  memoryFallbackStore.delete(buildSceneCommentsStorageKey(projectId, sceneId));
}
