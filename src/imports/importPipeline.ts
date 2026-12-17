import { parseMarkdownManuscript, type ParsedManuscript } from './markdownParser';
import { parseDocxFile } from './docxParser';
import type { Project, Act, Chapter, Scene } from '../types';
import { useWorkspaceStore } from '../stores/useWorkspaceStore';
import { db } from '../db/db';

export interface ImportOptions {
  mode: 'new_project' | 'append_to_current';
  universeTag?: string;
  projectStatus?: 'In Review' | 'Active Draft' | 'Plotting' | 'Editing';
  targetWords?: number;
}

/**
 * Procesa cualquier archivo soportado (.md, .markdown, .txt, .docx) y devuelve el manuscrito analizado.
 */
export async function parseFileToManuscript(file: File): Promise<ParsedManuscript> {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';

  if (extension === 'docx') {
    return parseDocxFile(file, file.name);
  }

  if (['md', 'markdown', 'txt'].includes(extension)) {
    const text = await file.text();
    const fallbackTitle = file.name.replace(/\.[^/.]+$/, '');
    return parseMarkdownManuscript(text, fallbackTitle);
  }

  throw new Error(`Formato de archivo no soportado (.${extension}). Utiliza .md, .markdown, .txt o .docx.`);
}

/**
 * Crea un nuevo proyecto en Isekaiser a partir del manuscrito parseado.
 */
export async function createProjectFromImport(
  parsed: ParsedManuscript,
  options?: Partial<ImportOptions>
): Promise<Project> {
  const now = new Date().toISOString();
  const projectId = `proj-imp-${Date.now()}`;

  const newProject: Project = {
    id: projectId,
    title: parsed.title || 'Proyecto Importado',
    universeTag: options?.universeTag || 'Fantasía / Ficción',
    status: options?.projectStatus || 'Active Draft',
    statusColor: 'green',
    totalWords: parsed.totalWords,
    targetWords: options?.targetWords || Math.max(50000, parsed.totalWords * 1.2),
    chapterCount: parsed.chapterCount,
    coverImage: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80',
    updatedAt: now,
    acts: parsed.acts,
  };

  // Guardar en base de datos
  await db.projects.put(newProject as any);

  // Actualizar store en memoria y seleccionar el nuevo proyecto
  const currentProjects = useWorkspaceStore.getState().projects;
  useWorkspaceStore.setState({
    projects: [newProject, ...currentProjects],
    activeProject: newProject,
  });

  return newProject;
}

/**
 * Añade los capítulos o actos importados al proyecto activo existente.
 */
export async function appendImportToProject(
  parsed: ParsedManuscript,
  targetProject: Project
): Promise<Project> {
  const now = new Date().toISOString();
  const updatedActs = [...targetProject.acts];

  // Si el proyecto no tiene actos, asignar directamente
  if (updatedActs.length === 0) {
    updatedActs.push(...parsed.acts);
  } else {
    // Si el archivo importado tiene múltiples actos, anexarlos
    if (parsed.acts.length > 1) {
      updatedActs.push(...parsed.acts);
    } else {
      // Si solo tiene un acto (o capítulos sueltos), anexar los capítulos al último acto del proyecto
      const targetAct = updatedActs[updatedActs.length - 1];
      const incomingChapters = parsed.acts[0].chapters;
      targetAct.chapters = [...targetAct.chapters, ...incomingChapters];
    }
  }

  let totalWords = 0;
  let chapterCount = 0;
  for (const act of updatedActs) {
    chapterCount += act.chapters.length;
    for (const chap of act.chapters) {
      for (const scene of chap.scenes) {
        totalWords += scene.wordCount || 0;
      }
    }
  }

  const updatedProject: Project = {
    ...targetProject,
    acts: updatedActs,
    totalWords,
    chapterCount,
    updatedAt: now,
  };

  // Guardar en BD
  await db.projects.put(updatedProject as any);

  // Actualizar store
  const currentProjects = useWorkspaceStore.getState().projects;
  const nextProjects = currentProjects.map((p) => (p.id === updatedProject.id ? updatedProject : p));
  useWorkspaceStore.setState({
    projects: nextProjects,
    activeProject: updatedProject,
  });

  return updatedProject;
}
