import type { Act, Chapter, Scene, Block } from '../types';

export interface ParsedManuscript {
  title: string;
  acts: Act[];
  totalWords: number;
  chapterCount: number;
}

/**
 * Convierte texto Markdown a HTML limpio y semántico compatible con el editor Tiptap de Isekaiser.
 */
export function markdownToHtml(mdText: string): string {
  if (!mdText.trim()) return '<p></p>';

  const paragraphs = mdText
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const htmlParagraphs = paragraphs.map((para) => {
    // Encabezados secundarios dentro de una escena
    if (para.startsWith('#### ')) {
      return `<h4>${escapeAndFormatInline(para.slice(5))}</h4>`;
    }

    // Citas en bloque
    if (para.startsWith('> ')) {
      const quoteContent = para
        .split('\n')
        .map((l) => l.replace(/^>\s?/, ''))
        .join(' ');
      return `<blockquote><p>${escapeAndFormatInline(quoteContent)}</p></blockquote>`;
    }

    // Párrafos regulares con formato inline
    const formatted = escapeAndFormatInline(para);
    return `<p>${formatted}</p>`;
  });

  return htmlParagraphs.join('');
}

function escapeAndFormatInline(text: string): string {
  let res = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Negrita (** o __)
  res = res.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  res = res.replace(/__(.*?)__/g, '<strong>$1</strong>');

  // Cursiva (* o _)
  res = res.replace(/\*(.*?)\*/g, '<em>$1</em>');
  res = res.replace(/(^|\s)_(.*?)_(\s|$)/g, '$1<em>$2</em>$3');

  // Código inline
  res = res.replace(/`(.*?)`/g, '<code>$1</code>');

  return res;
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Parsea un documento Markdown completo extrayendo su estructura jerárquica:
 * Actos (# Acto...) -> Capítulos (## Capítulo...) -> Escenas (### Escena o separadores *** / ---).
 */
export function parseMarkdownManuscript(
  rawContent: string,
  fallbackTitle = 'Manuscrito Importado'
): ParsedManuscript {
  const lines = rawContent.split(/\r?\n/);
  let detectedTitle = '';

  interface RawScene {
    title: string;
    lines: string[];
  }

  interface RawChapter {
    title: string;
    scenes: RawScene[];
  }

  interface RawAct {
    title: string;
    chapters: RawChapter[];
  }

  const rawActs: RawAct[] = [];

  let currentAct: RawAct | null = null;
  let currentChapter: RawChapter | null = null;
  let currentScene: RawScene | null = null;

  const ensureScene = (sceneTitle = 'Escena 1') => {
    if (!currentAct) {
      currentAct = { title: 'Acto I', chapters: [] };
      rawActs.push(currentAct);
    }
    if (!currentChapter) {
      currentChapter = { title: 'Capítulo 1', scenes: [] };
      currentAct.chapters.push(currentChapter);
    }
    if (!currentScene) {
      currentScene = { title: sceneTitle, lines: [] };
      currentChapter.scenes.push(currentScene);
    }
  };

  const sceneSeparatorRegex = /^(\*\s*\*\s*\*|---|_{3,})\s*$/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Título principal o Acto (# Encabezado 1)
    if (trimmed.startsWith('# ')) {
      const heading = trimmed.slice(2).trim();

      // Si parece el título del libro en la primera línea o no contiene "Acto"
      if (!detectedTitle && !heading.toLowerCase().includes('acto') && !heading.toLowerCase().includes('act')) {
        detectedTitle = heading;
        continue;
      }

      // Es un Acto
      currentAct = { title: heading, chapters: [] };
      rawActs.push(currentAct);
      currentChapter = null;
      currentScene = null;
      continue;
    }

    // 2. Capítulo (## Encabezado 2)
    if (trimmed.startsWith('## ')) {
      const heading = trimmed.slice(3).trim();
      if (!currentAct) {
        currentAct = { title: 'Acto I', chapters: [] };
        rawActs.push(currentAct);
      }
      currentChapter = { title: heading, scenes: [] };
      currentAct.chapters.push(currentChapter);
      currentScene = null;
      continue;
    }

    // 3. Escena explícita (### Encabezado 3)
    if (trimmed.startsWith('### ')) {
      const heading = trimmed.slice(4).trim();
      if (!currentAct) {
        currentAct = { title: 'Acto I', chapters: [] };
        rawActs.push(currentAct);
      }
      if (!currentChapter) {
        currentChapter = { title: 'Capítulo 1', scenes: [] };
        currentAct.chapters.push(currentChapter);
      }
      // Si la escena actual no tiene líneas (ej. recién creada por un separador ***), reutilizarla
      if (currentScene && currentScene.lines.length === 0) {
        currentScene.title = heading;
      } else {
        currentScene = { title: heading, lines: [] };
        currentChapter.scenes.push(currentScene);
      }
      continue;
    }

    // 4. Separador de escena literario (*** o ---)
    if (sceneSeparatorRegex.test(trimmed)) {
      if (currentChapter && currentScene && currentScene.lines.length > 0) {
        const nextSceneNum = currentChapter.scenes.length + 1;
        currentScene = { title: `Escena ${nextSceneNum}`, lines: [] };
        currentChapter.scenes.push(currentScene);
        continue;
      }
    }

    // 5. Contenido de la escena actual
    if (trimmed.length > 0 || (currentScene && currentScene.lines.length > 0)) {
      ensureScene();
      currentScene!.lines.push(line);
    }
  }

  // Si no se detectó nada, crear una escena mínima
  if (rawActs.length === 0) {
    rawActs.push({
      title: 'Acto I',
      chapters: [
        {
          title: 'Capítulo 1',
          scenes: [{ title: 'Escena 1', lines: lines }],
        },
      ],
    });
  }

  // Convertir a modelos formales con IDs únicos y conteos de palabras
  let totalWords = 0;
  let totalChapters = 0;
  const now = Date.now();

  const finalActs: Act[] = rawActs.map((rAct, actIdx) => {
    const actId = `act-imp-${now}-${actIdx + 1}`;
    const chapters: Chapter[] = rAct.chapters.map((rChap, chapIdx) => {
      totalChapters++;
      const chapId = `chap-imp-${now}-${actIdx + 1}-${chapIdx + 1}`;

      const scenes: Scene[] = rChap.scenes.map((rScene, sceneIdx) => {
        const rawSceneText = rScene.lines.join('\n').trim();
        const htmlContent = markdownToHtml(rawSceneText);
        const wordCount = countWords(rawSceneText);
        totalWords += wordCount;

        const sceneId = `sc-imp-${now}-${actIdx + 1}-${chapIdx + 1}-${sceneIdx + 1}`;

        // Crear bloques tipográficos por defecto
        const blockParagraphs = rawSceneText.split(/\n\s*\n/).filter(Boolean);
        const blocks: Block[] = blockParagraphs.map((para, bIdx) => ({
          id: `blk-${sceneId}-${bIdx + 1}`,
          type: 'paragraph',
          text: para.replace(/[*_#>`]/g, '').trim(),
          align: 'justify',
        }));

        return {
          id: sceneId,
          title: rScene.title || `Escena ${sceneIdx + 1}`,
          wordCount,
          status: 'Draft',
          content: htmlContent,
          notes: '',
          detectedEntityIds: [],
          blocks: blocks.length > 0 ? blocks : undefined,
        };
      });

      return {
        id: chapId,
        title: rChap.title || `Capítulo ${chapIdx + 1}`,
        actId,
        scenes: scenes.length > 0 ? scenes : [
          {
            id: `sc-imp-${now}-${actIdx + 1}-${chapIdx + 1}-1`,
            title: 'Escena 1',
            wordCount: 0,
            status: 'Draft',
            content: '<p></p>',
            notes: '',
            detectedEntityIds: [],
          },
        ],
      };
    });

    return {
      id: actId,
      title: rAct.title || `Acto ${actIdx + 1}`,
      chapters,
    };
  });

  return {
    title: detectedTitle || fallbackTitle,
    acts: finalActs,
    totalWords,
    chapterCount: totalChapters,
  };
}
