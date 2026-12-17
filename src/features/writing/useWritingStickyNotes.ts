import { useState, useEffect, useCallback } from 'react';

export type StickyNoteColor = 'yellow' | 'mint' | 'lavender' | 'rose' | 'terracotta' | 'slate';

export interface WritingStickyNote {
  id: string;
  projectId: string;
  sceneId?: string;
  pageIndex?: number; // 0-based page/sheet index
  x: number;
  y: number;
  width: number;
  height: number;
  color: StickyNoteColor;
  title: string;
  content: string;
  image?: string; // Base64 data URI or image URL
  isCollapsed?: boolean;
  createdAt: number;
  updatedAt: number;
}

const STORAGE_KEY_PREFIX = 'isekaiser.stickyNotes.';
const VISIBILITY_KEY = 'isekaiser.stickyNotesVisible';

export function useWritingStickyNotes(projectId: string, currentSceneId?: string) {
  const storageKey = `${STORAGE_KEY_PREFIX}${projectId}`;

  const [notes, setNotes] = useState<WritingStickyNote[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        return JSON.parse(saved) as WritingStickyNote[];
      }
    } catch (e) {
      console.warn('Failed to load sticky notes from localStorage:', e);
    }
    return [];
  });

  const [isVisible, setIsVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(VISIBILITY_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  // Persist notes
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(notes));
    } catch (e) {
      console.warn('Failed to save sticky notes to localStorage:', e);
    }
  }, [storageKey, notes]);

  // Persist visibility
  useEffect(() => {
    try {
      localStorage.setItem(VISIBILITY_KEY, String(isVisible));
    } catch (e) {
      console.warn('Failed to save sticky notes visibility:', e);
    }
  }, [isVisible]);

  // Add a new sticky note
  const addNote = useCallback(
    (initialProps?: Partial<WritingStickyNote>): WritingStickyNote => {
      const defaultColors: StickyNoteColor[] = ['yellow', 'mint', 'lavender', 'rose', 'terracotta'];
      const randomColor = defaultColors[Math.floor(Math.random() * defaultColors.length)];

      // Cascade placement so notes don't overlap completely within the sheet
      const count = notes.length;
      const defaultX = 24 + (count % 4) * 24;
      const defaultY = 36 + (count % 4) * 36;

      const newNote: WritingStickyNote = {
        id: `note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        projectId,
        sceneId: currentSceneId,
        pageIndex: initialProps && 'pageIndex' in initialProps ? initialProps.pageIndex : 0,
        x: initialProps?.x ?? defaultX,
        y: initialProps?.y ?? defaultY,
        width: initialProps?.width ?? 292,
        height: initialProps?.height ?? 220,
        color: initialProps?.color ?? randomColor,
        title: initialProps?.title ?? '',
        content: initialProps?.content ?? '',
        image: initialProps?.image,
        isCollapsed: initialProps?.isCollapsed ?? false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      setNotes((prev) => [newNote, ...prev]);
      if (!isVisible) setIsVisible(true);
      return newNote;
    },
    [projectId, currentSceneId, notes.length, isVisible]
  );

  const updateNote = useCallback((id: string, updates: Partial<WritingStickyNote>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n))
    );
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearNotes = useCallback(() => {
    setNotes([]);
  }, []);

  const toggleVisibility = useCallback(() => {
    setIsVisible((prev) => !prev);
  }, []);

  // Reconciliar notas cuando el total de hojas se reduce dinámicamente (ej: borrado con Backspace)
  // Las notas huérfanas pasan automáticamente a "Sin Asignar" (pageIndex: undefined) para nunca perderse
  const reconcileWithPageCount = useCallback((totalPages: number) => {
    if (totalPages <= 0) return;
    setNotes((prev) => {
      let changed = false;
      const updated = prev.map((note) => {
        if (currentSceneId && note.sceneId && note.sceneId !== currentSceneId) {
          return note;
        }
        if (note.pageIndex === undefined || note.pageIndex === null) {
          return note;
        }
        if (note.pageIndex >= totalPages) {
          changed = true;
          return {
            ...note,
            pageIndex: undefined, // Se guarda en "Sin Asignar"
            updatedAt: Date.now(),
          };
        }
        return note;
      });
      return changed ? updated : prev;
    });
  }, [currentSceneId]);

  // Manejar eliminación de hoja desde la herramienta de miniaturas / borrado de hojas
  const handlePageDeleted = useCallback((deletedPageIndex: number, keepNotes: boolean = true) => {
    setNotes((prev) => {
      const updated: WritingStickyNote[] = [];
      for (const note of prev) {
        if (currentSceneId && note.sceneId && note.sceneId !== currentSceneId) {
          updated.push(note);
          continue;
        }
        if (note.pageIndex === undefined || note.pageIndex === null) {
          updated.push(note);
          continue;
        }
        if (note.pageIndex === deletedPageIndex) {
          if (keepNotes) {
            // Guardar en "Sin Asignar" para que el usuario la reasigne a donde desee
            updated.push({
              ...note,
              pageIndex: undefined,
              updatedAt: Date.now(),
            });
          }
          // Si keepNotes es false, se elimina junto con la hoja
        } else if (note.pageIndex > deletedPageIndex) {
          // Desplazar 1 página hacia arriba porque la hoja anterior desapareció
          updated.push({
            ...note,
            pageIndex: note.pageIndex - 1,
            updatedAt: Date.now(),
          });
        } else {
          updated.push(note);
        }
      }
      return updated;
    });
  }, [currentSceneId]);

  // Manejar reordenamiento de hojas (mover arriba, abajo o drag reorder)
  const handlePageReordered = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setNotes((prev) => {
      return prev.map((note) => {
        if (currentSceneId && note.sceneId && note.sceneId !== currentSceneId) {
          return note;
        }
        const pIdx = note.pageIndex ?? 0;
        if (pIdx === fromIndex) {
          return { ...note, pageIndex: toIndex, updatedAt: Date.now() };
        }
        if (fromIndex < toIndex) {
          if (pIdx > fromIndex && pIdx <= toIndex) {
            return { ...note, pageIndex: pIdx - 1, updatedAt: Date.now() };
          }
        } else {
          if (pIdx >= toIndex && pIdx < fromIndex) {
            return { ...note, pageIndex: pIdx + 1, updatedAt: Date.now() };
          }
        }
        return note;
      });
    });
  }, [currentSceneId]);

  return {
    notes,
    isVisible,
    setIsVisible,
    toggleVisibility,
    addNote,
    updateNote,
    deleteNote,
    clearNotes,
    reconcileWithPageCount,
    handlePageDeleted,
    handlePageReordered,
  };
}

