import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addSceneComment,
  deleteSceneComment,
  getSceneComments,
  toggleSceneCommentResolved,
  type CommentCategory,
  type SceneComment,
} from './sceneComments';

export interface AddSceneCommentParams {
  blockId?: string;
  blockIds?: string[];
  quotedText?: string;
  body: string;
  category?: CommentCategory;
}

export function useSceneComments(projectId: string, sceneId?: string) {
  const [comments, setComments] = useState<SceneComment[]>(() =>
    sceneId ? getSceneComments(projectId, sceneId) : [],
  );

  useEffect(() => {
    if (!projectId || !sceneId) {
      setComments([]);
      return;
    }
    setComments(getSceneComments(projectId, sceneId));
  }, [projectId, sceneId]);

  const addComment = useCallback(
    (params: AddSceneCommentParams) => {
      if (!projectId || !sceneId) return;
      const updated = addSceneComment(projectId, sceneId, params);
      setComments(updated);
    },
    [projectId, sceneId],
  );

  const toggleResolved = useCallback(
    (commentId: string) => {
      if (!projectId || !sceneId) return;
      const updated = toggleSceneCommentResolved(projectId, sceneId, commentId);
      setComments(updated);
    },
    [projectId, sceneId],
  );

  const deleteComment = useCallback(
    (commentId: string) => {
      if (!projectId || !sceneId) return;
      const updated = deleteSceneComment(projectId, sceneId, commentId);
      setComments(updated);
    },
    [projectId, sceneId],
  );

  const pendingCount = useMemo(
    () => comments.filter((comment) => !comment.resolved).length,
    [comments],
  );

  return {
    comments,
    pendingCount,
    addComment,
    toggleResolved,
    deleteComment,
  };
}
