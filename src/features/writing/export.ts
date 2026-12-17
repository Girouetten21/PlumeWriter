import { Project, Scene, Act, Chapter } from '../../types';

// ---------------------------------------------------------------------------
// MOTOR DE EXPORTACIÓN MULTI-ALCANCE — Isekaiser
// ---------------------------------------------------------------------------
// Formatos soportados:
//  - Word (.doc): Documento Word HTML nativo compatible con MS Word, LibreOffice, Google Docs.
//  - PDF: Impresión de alta fidelidad con CSS dedicado y saltos de página.
//  - Markdown (.md): Archivo formateado para Obsidian, Notion o editores de texto.
//  - Texto Plano (.txt): Manuscrito limpio.
// ---------------------------------------------------------------------------

export type ExportScope = 'scene' | 'chapter' | 'act' | 'project';
export type ExportFormat = 'word' | 'pdf' | 'markdown' | 'text';

export interface ExportOptions {
  includeCover?: boolean;
  includeTableOfContents?: boolean;
  includeSceneHeaders?: boolean;
  includeChapterHeaders?: boolean;
  includeActHeaders?: boolean;
  pageBreakBetweenChapters?: boolean;
  authorName?: string;
}

export interface ExportPayload {
  project: Project;
  scope: ExportScope;
  format: ExportFormat;
  options: ExportOptions;
  activeScene?: Scene;
  activeChapter?: Chapter;
  activeAct?: Act;
}

const escapeHtml = (text: string): string =>
  (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Convierte texto plano o bloques a párrafos HTML */
const paragraphsToHtml = (text: string): string => {
  if (!text) return '<p></p>';
  const lines = text.split(/\r?\n/);
  const paragraphs: string[] = [];
  let buffer: string[] = [];

  const flush = () => {
    if (buffer.length) {
      paragraphs.push(`<p>${buffer.map(escapeHtml).join('<br/>')}</p>`);
      buffer = [];
    }
  };

  for (const line of lines) {
    if (line.trim() === '') {
      flush();
    } else {
      buffer.push(line);
    }
  }
  flush();
  return paragraphs.join('\n');
};

/** Sanitiza nombres de archivo para descarga */
export function sanitizeFilename(name: string): string {
  const cleaned = (name || '')
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'manuscrito';
}

/** Descarga un blob en el navegador */
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// CONSTRUCTORES DE CONTENIDO
// ---------------------------------------------------------------------------

interface SectionItem {
  actTitle?: string;
  chapterTitle?: string;
  sceneTitle: string;
  content: string;
}

function gatherSections(payload: ExportPayload): { title: string; subtitle: string; sections: SectionItem[] } {
  const { project, scope, activeScene, activeChapter, activeAct } = payload;
  const sections: SectionItem[] = [];
  let title = project.title;
  let subtitle = '';

  if (scope === 'scene' && activeScene) {
    title = activeScene.title;
    subtitle = `${activeAct?.title || ''} • ${activeChapter?.title || ''}`;
    sections.push({
      actTitle: activeAct?.title,
      chapterTitle: activeChapter?.title,
      sceneTitle: activeScene.title,
      content: activeScene.content || '',
    });
  } else if (scope === 'chapter' && activeChapter) {
    title = activeChapter.title;
    subtitle = `${activeAct?.title || ''} • ${project.title}`;
    for (const sc of activeChapter.scenes) {
      sections.push({
        actTitle: activeAct?.title,
        chapterTitle: activeChapter.title,
        sceneTitle: sc.title,
        content: sc.content || '',
      });
    }
  } else if (scope === 'act' && activeAct) {
    title = activeAct.title;
    subtitle = project.title;
    for (const ch of activeAct.chapters) {
      for (const sc of ch.scenes) {
        sections.push({
          actTitle: activeAct.title,
          chapterTitle: ch.title,
          sceneTitle: sc.title,
          content: sc.content || '',
        });
      }
    }
  } else {
    // Project complete
    title = project.title;
    subtitle = `Universo: ${project.universeTag || 'Ficción'}`;
    for (const act of project.acts) {
      for (const ch of act.chapters) {
        for (const sc of ch.scenes) {
          sections.push({
            actTitle: act.title,
            chapterTitle: ch.title,
            sceneTitle: sc.title,
            content: sc.content || '',
          });
        }
      }
    }
  }

  return { title, subtitle, sections };
}

// ---------------------------------------------------------------------------
// 1. EXPORTACIÓN A WORD (.doc)
// ---------------------------------------------------------------------------
export function exportToWord(payload: ExportPayload): void {
  const { title, subtitle, sections } = gatherSections(payload);
  const author = payload.options.authorName || 'Isekaiser';

  let bodyHtml = '';

  // Portada si está seleccionada
  if (payload.options.includeCover && (payload.scope === 'project' || payload.scope === 'act')) {
    bodyHtml += `
      <div class="cover-page" style="text-align: center; margin-top: 150pt; margin-bottom: 250pt; page-break-after: always;">
        <h1 style="font-size: 28pt; font-weight: bold; margin-bottom: 12pt;">${escapeHtml(title)}</h1>
        <p style="font-size: 14pt; color: #555; margin-bottom: 24pt;">${escapeHtml(subtitle)}</p>
        <p style="font-size: 12pt; margin-top: 50pt;">Por <strong>${escapeHtml(author)}</strong></p>
      </div>
    `;
  }

  let lastAct = '';
  let lastChap = '';

  sections.forEach((sec, idx) => {
    // Cambio de acto
    if (payload.options.includeActHeaders && sec.actTitle && sec.actTitle !== lastAct && payload.scope !== 'scene') {
      lastAct = sec.actTitle;
      bodyHtml += `
        <div class="act-header" style="text-align: center; margin-top: 30pt; margin-bottom: 20pt; page-break-before: always;">
          <h2 style="font-size: 20pt; font-weight: bold; text-transform: uppercase; color: #2C221E;">${escapeHtml(sec.actTitle)}</h2>
        </div>
      `;
    }

    // Cambio de capítulo
    if (payload.options.includeChapterHeaders && sec.chapterTitle && sec.chapterTitle !== lastChap && payload.scope !== 'scene') {
      lastChap = sec.chapterTitle;
      const pageBreak = payload.options.pageBreakBetweenChapters && idx > 0 ? 'page-break-before: always;' : 'margin-top: 25pt;';
      bodyHtml += `
        <div class="chap-header" style="text-align: center; ${pageBreak} margin-bottom: 16pt;">
          <h3 style="font-size: 16pt; font-weight: bold; color: #333;">${escapeHtml(sec.chapterTitle)}</h3>
        </div>
      `;
    }

    // Título de escena si está habilitado
    if (payload.options.includeSceneHeaders && sec.sceneTitle && payload.scope !== 'scene') {
      bodyHtml += `
        <h4 style="font-size: 13pt; font-style: italic; color: #666; margin-top: 18pt; margin-bottom: 8pt;">${escapeHtml(sec.sceneTitle)}</h4>
      `;
    } else if (payload.scope === 'scene') {
      bodyHtml += `
        <h1 style="font-size: 20pt; text-align: center; margin-bottom: 6pt;">${escapeHtml(sec.sceneTitle)}</h1>
        <div style="font-size: 11pt; color: #666; text-align: center; margin-bottom: 20pt;">${escapeHtml(subtitle)}</div>
      `;
    }

    bodyHtml += paragraphsToHtml(sec.content);
  });

  const fullHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument>
</xml>
<![endif]-->
<style>
  @page {
    size: 21.59cm 27.94cm;
    margin: 2.54cm 2.54cm 2.54cm 2.54cm;
    mso-page-orientation: portrait;
  }
  body {
    font-family: "Georgia", "Times New Roman", serif;
    font-size: 12pt;
    line-height: 1.8;
    color: #111;
  }
  h1, h2, h3, h4 { font-family: "Georgia", serif; }
  p {
    text-indent: 1.25cm;
    margin: 0 0 0.3cm;
    text-align: justify;
  }
  blockquote {
    margin: 1cm 1.5cm;
    font-style: italic;
    color: #444;
  }
</style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

  const blob = new Blob([fullHtml], { type: 'application/msword;charset=utf-8' });
  downloadBlob(blob, `${sanitizeFilename(title)}.doc`);
}

// ---------------------------------------------------------------------------
// 2. EXPORTACIÓN A PDF (Print Dialog con estilos profesionales)
// ---------------------------------------------------------------------------
export function exportToPdf(payload: ExportPayload): void {
  const { title, subtitle, sections } = gatherSections(payload);
  const author = payload.options.authorName || 'Isekaiser';

  let bodyHtml = '';

  if (payload.options.includeCover && (payload.scope === 'project' || payload.scope === 'act')) {
    bodyHtml += `
      <div class="pdf-cover">
        <h1 class="pdf-cover-title">${escapeHtml(title)}</h1>
        <p class="pdf-cover-sub">${escapeHtml(subtitle)}</p>
        <p class="pdf-cover-author">Por <strong>${escapeHtml(author)}</strong></p>
      </div>
    `;
  }

  let lastAct = '';
  let lastChap = '';

  sections.forEach((sec, idx) => {
    if (payload.options.includeActHeaders && sec.actTitle && sec.actTitle !== lastAct && payload.scope !== 'scene') {
      lastAct = sec.actTitle;
      bodyHtml += `
        <div class="pdf-act-header">
          <h2>${escapeHtml(sec.actTitle)}</h2>
        </div>
      `;
    }

    if (payload.options.includeChapterHeaders && sec.chapterTitle && sec.chapterTitle !== lastChap && payload.scope !== 'scene') {
      lastChap = sec.chapterTitle;
      const breakClass = payload.options.pageBreakBetweenChapters && idx > 0 ? 'page-break-before' : '';
      bodyHtml += `
        <div class="pdf-chap-header ${breakClass}">
          <h3>${escapeHtml(sec.chapterTitle)}</h3>
        </div>
      `;
    }

    if (payload.options.includeSceneHeaders && sec.sceneTitle && payload.scope !== 'scene') {
      bodyHtml += `<h4 class="pdf-scene-header">${escapeHtml(sec.sceneTitle)}</h4>`;
    } else if (payload.scope === 'scene') {
      bodyHtml += `
        <h1 class="pdf-single-title">${escapeHtml(sec.sceneTitle)}</h1>
        <div class="pdf-single-meta">${escapeHtml(subtitle)}</div>
      `;
    }

    bodyHtml += paragraphsToHtml(sec.content);
  });

  const printRoot = document.createElement('div');
  printRoot.id = 'isekaiser-print-root';
  printRoot.innerHTML = `<div class="isekaiser-pdf-container">${bodyHtml}</div>`;
  document.body.appendChild(printRoot);

  const style = document.createElement('style');
  style.id = 'isekaiser-print-style';
  style.textContent = `
    @media print {
      body > *:not(#isekaiser-print-root) { display: none !important; }
      #isekaiser-print-root { display: block !important; }
      @page {
        size: letter portrait;
        margin: 2.5cm;
      }
      .isekaiser-pdf-container {
        font-family: "Georgia", "Times New Roman", serif;
        font-size: 11.5pt;
        line-height: 1.8;
        color: #000;
      }
      .pdf-cover {
        text-align: center;
        page-break-after: always;
        padding-top: 30vh;
      }
      .pdf-cover-title { font-size: 26pt; font-weight: bold; margin-bottom: 12pt; }
      .pdf-cover-sub { font-size: 13pt; color: #555; margin-bottom: 30pt; }
      .pdf-cover-author { font-size: 12pt; }
      .pdf-act-header {
        text-align: center;
        page-break-before: always;
        margin-top: 40pt;
        margin-bottom: 20pt;
      }
      .pdf-act-header h2 { font-size: 18pt; text-transform: uppercase; }
      .pdf-chap-header {
        text-align: center;
        margin-top: 24pt;
        margin-bottom: 14pt;
      }
      .pdf-chap-header h3 { font-size: 14pt; }
      .page-break-before { page-break-before: always; }
      .pdf-scene-header { font-size: 12pt; font-style: italic; color: #444; margin-top: 14pt; margin-bottom: 6pt; }
      .pdf-single-title { font-size: 18pt; text-align: center; margin-bottom: 4pt; }
      .pdf-single-meta { font-size: 10.5pt; color: #666; text-align: center; margin-bottom: 20pt; }
      p { text-indent: 1.25cm; margin: 0 0 0.35cm; text-align: justify; }
    }
  `;
  document.head.appendChild(style);

  window.print();

  setTimeout(() => {
    printRoot.remove();
    style.remove();
  }, 1000);
}

// ---------------------------------------------------------------------------
// 3. EXPORTACIÓN A MARKDOWN (.md)
// ---------------------------------------------------------------------------
export function exportToMarkdown(payload: ExportPayload): void {
  const { title, subtitle, sections } = gatherSections(payload);
  const author = payload.options.authorName || 'Isekaiser';

  let md = `# ${title}\n\n`;
  if (subtitle) md += `*${subtitle}*  \n`;
  md += `**Autor:** ${author}  \n`;
  md += `**Fecha de exportación:** ${new Date().toLocaleDateString()}  \n\n---\n\n`;

  let lastAct = '';
  let lastChap = '';

  sections.forEach((sec) => {
    if (payload.options.includeActHeaders && sec.actTitle && sec.actTitle !== lastAct && payload.scope !== 'scene') {
      lastAct = sec.actTitle;
      md += `\n# 🎭 ${sec.actTitle}\n\n`;
    }

    if (payload.options.includeChapterHeaders && sec.chapterTitle && sec.chapterTitle !== lastChap && payload.scope !== 'scene') {
      lastChap = sec.chapterTitle;
      md += `\n## 📖 ${sec.chapterTitle}\n\n`;
    }

    if (payload.options.includeSceneHeaders && sec.sceneTitle && payload.scope !== 'scene') {
      md += `### 🎬 ${sec.sceneTitle}\n\n`;
    }

    md += `${sec.content.trim()}\n\n`;
  });

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, `${sanitizeFilename(title)}.md`);
}

// ---------------------------------------------------------------------------
// 4. EXPORTACIÓN A TEXTO PLANO (.txt)
// ---------------------------------------------------------------------------
export function exportToPlainText(payload: ExportPayload): void {
  const { title, sections } = gatherSections(payload);
  const author = payload.options.authorName || 'Isekaiser';

  let txt = `======================================================================\n`;
  txt += `${title.toUpperCase()}\n`;
  txt += `Autor: ${author}\n`;
  txt += `Fecha: ${new Date().toLocaleDateString()}\n`;
  txt += `======================================================================\n\n`;

  let lastAct = '';
  let lastChap = '';

  sections.forEach((sec) => {
    if (payload.options.includeActHeaders && sec.actTitle && sec.actTitle !== lastAct && payload.scope !== 'scene') {
      lastAct = sec.actTitle;
      txt += `\n[ ${sec.actTitle.toUpperCase()} ]\n\n`;
    }

    if (payload.options.includeChapterHeaders && sec.chapterTitle && sec.chapterTitle !== lastChap && payload.scope !== 'scene') {
      lastChap = sec.chapterTitle;
      txt += `\n--- ${sec.chapterTitle} ---\n\n`;
    }

    if (payload.options.includeSceneHeaders && sec.sceneTitle && payload.scope !== 'scene') {
      txt += `* ${sec.sceneTitle} *\n\n`;
    }

    txt += `${sec.content.trim()}\n\n`;
  });

  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, `${sanitizeFilename(title)}.txt`);
}

// ---------------------------------------------------------------------------
// DESPACHADOR GLOBAL DE EXPORTACIÓN
// ---------------------------------------------------------------------------
export function handleExport(payload: ExportPayload): void {
  switch (payload.format) {
    case 'word':
      exportToWord(payload);
      break;
    case 'pdf':
      exportToPdf(payload);
      break;
    case 'markdown':
      exportToMarkdown(payload);
      break;
    case 'text':
      exportToPlainText(payload);
      break;
  }
}