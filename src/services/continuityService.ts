import type { Entity, MatrixEvent, Project } from '../types';
import { ensureBlocks } from '../features/writing/blocks';

export interface ContinuityIssue {
  id: string;
  category: 'continuity' | 'editorial';
  severity: 'warning' | 'info';
  title: string;
  detail: string;
  sceneId?: string;
  sceneTitle?: string;
  entityId?: string;
}

export interface ContinuityReport {
  issues: ContinuityIssue[];
  continuityCount: number;
  editorialCount: number;
  score: number;
}

function escapeNameRegExp(name: string): string {
  return name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function analyzeProjectContinuity(
  project: Project,
  entities: Entity[],
  matrixEvents: MatrixEvent[]
): ContinuityReport {
  const issues: ContinuityIssue[] = [];
  const chapterIds = new Set<string>();
  const allSceneTexts: string[] = [];

  for (const act of project.acts) {
    for (const chapter of act.chapters) {
      chapterIds.add(chapter.id);

      for (const scene of chapter.scenes) {
        const blocks = ensureBlocks(scene.content ?? '', scene.blocks, scene.id);
        const plainText = blocks.map((b) => b.text).join('\n');
        allSceneTexts.push(plainText);

        // 1. Escena vacía o en borrador mínimo (< 50 palabras)
        const wc = scene.wordCount ?? plainText.trim().split(/\s+/).filter(Boolean).length;
        if (wc < 50) {
          issues.push({
            id: `stub-${scene.id}`,
            category: 'continuity',
            severity: 'info',
            title: `Escena breve o sin desarrollar (${wc} palabras)`,
            detail: `${act.title} • ${chapter.title} • "${scene.title}" tiene menos de 50 palabras.`,
            sceneId: scene.id,
            sceneTitle: scene.title,
          });
        }

        // 2. Revisión ortotipográfica y de estilo por escena (offline)
        let dupCount = 0;
        let doubleSpaceCount = 0;
        let punctSpaceCount = 0;
        let hyphenCount = 0;
        let overusedWord: { word: string; count: number } | null = null;

        for (const block of blocks) {
          const text = block.text || '';
          if (!text.trim()) continue;

          // Palabra consecutiva repetida ("el el", "pero pero")
          const dupMatches = text.match(/\b([\p{L}]{2,})\s+\1\b/giu);
          if (dupMatches) dupCount += dupMatches.length;

          // Espacios dobles
          const dsMatches = text.match(/[ ]{2,}/g);
          if (dsMatches) doubleSpaceCount += dsMatches.length;

          // Espacio antes de puntuación
          const psMatches = text.match(/\s+[,.;:!?]/g);
          if (psMatches) punctSpaceCount += psMatches.length;

          // Guiones dobles sin convertir a raya (—)
          const hyMatches = text.match(/--/g);
          if (hyMatches) hyphenCount += hyMatches.length;

          // Cacofonía / palabra repetida en exceso en un mismo párrafo (>= 4 veces, >= 5 letras)
          if (!overusedWord) {
            const wordFreq = new Map<string, number>();
            const words = text.toLowerCase().match(/\b[\p{L}]{5,}\b/gu) || [];
            for (const w of words) {
              const next = (wordFreq.get(w) || 0) + 1;
              wordFreq.set(w, next);
              if (next >= 4) {
                overusedWord = { word: w, count: next };
                break;
              }
            }
          }
        }

        if (dupCount > 0) {
          issues.push({
            id: `dup-${scene.id}`,
            category: 'editorial',
            severity: 'warning',
            title: `Palabras duplicadas consecutivas (${dupCount})`,
            detail: `Se detectaron palabras repetidas seguidas en "${scene.title}".`,
            sceneId: scene.id,
            sceneTitle: scene.title,
          });
        }

        if (doubleSpaceCount > 0 || punctSpaceCount > 0) {
          issues.push({
            id: `spacing-${scene.id}`,
            category: 'editorial',
            severity: 'info',
            title: 'Espaciado o puntuación irregular',
            detail: `"${scene.title}" contiene ${doubleSpaceCount} espacio(s) doble(s) y ${punctSpaceCount} espacio(s) antes de signo de puntuación.`,
            sceneId: scene.id,
            sceneTitle: scene.title,
          });
        }

        if (hyphenCount > 0) {
          issues.push({
            id: `hyphen-${scene.id}`,
            category: 'editorial',
            severity: 'info',
            title: `Guiones dobles "--" sin convertir (${hyphenCount})`,
            detail: `"${scene.title}" usa "--" en lugar de raya de diálogo ("—").`,
            sceneId: scene.id,
            sceneTitle: scene.title,
          });
        }

        if (overusedWord) {
          issues.push({
            id: `repeat-${scene.id}`,
            category: 'editorial',
            severity: 'info',
            title: `Repetición frecuente de "${overusedWord.word}"`,
            detail: `Aparece ${overusedWord.count} veces en un mismo párrafo de "${scene.title}".`,
            sceneId: scene.id,
            sceneTitle: scene.title,
          });
        }
      }
    }
  }

  // 3. Entidades clave del proyecto que aún no aparecen mencionadas en ninguna escena
  const combinedCorpus = allSceneTexts.join('\n');
  const projectEntities = entities.filter(
    (e) => !e.projectId || e.projectId === project.id
  );

  for (const entity of projectEntities) {
    const isKeyRole =
      entity.role === 'Protagonist' ||
      entity.role === 'Antagonist' ||
      entity.projectId === project.id;
    if (!isKeyRole) continue;

    const escaped = escapeNameRegExp(entity.name);
    const hasMention =
      project.acts.some((a) =>
        a.chapters.some((c) =>
          c.scenes.some((s) => s.detectedEntityIds?.includes(entity.id))
        )
      ) || new RegExp(`@${escaped}\\b`, 'i').test(combinedCorpus);

    if (!hasMention) {
      issues.push({
        id: `unmentioned-${entity.id}`,
        category: 'continuity',
        severity: entity.role === 'Protagonist' || entity.role === 'Antagonist' ? 'warning' : 'info',
        title: `Entidad sin apariciones: ${entity.name}`,
        detail: `${entity.role || entity.type} presente en el Codex aún no ha sido mencionada en el manuscrito.`,
        entityId: entity.id,
      });
    }
  }

  // 4. Eventos huérfanos en Matrix Timeline
  const projectEvents = matrixEvents.filter(
    (ev) => !ev.projectId || ev.projectId === project.id
  );
  for (const ev of projectEvents) {
    if (ev.chapterId && !chapterIds.has(ev.chapterId)) {
      issues.push({
        id: `orphan-event-${ev.id}`,
        category: 'continuity',
        severity: 'warning',
        title: `Evento de Timeline sin capítulo válido: "${ev.title}"`,
        detail: `El evento referencia al capítulo "${ev.chapterId}" que ya no existe en el proyecto.`,
      });
    }
  }

  const continuityCount = issues.filter((i) => i.category === 'continuity').length;
  const editorialCount = issues.filter((i) => i.category === 'editorial').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;
  const score = Math.max(0, 100 - warningCount * 6 - infoCount * 2);

  return {
    issues,
    continuityCount,
    editorialCount,
    score,
  };
}
