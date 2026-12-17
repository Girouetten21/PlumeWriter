import { Block } from '../../types';
import { SheetGeometry } from './geometry';
import type { BlockMeasurer } from './measure';

/**
 * MOTOR DE PAGINACIÓN Y REFLOW POR CAPACIDAD DE LÍNEAS — Isekaiser
 * =============================================================================
 * Calcula de forma determinista la cantidad máxima de líneas que soporta cada hoja
 * física según su tamaño (Carta, A4, Oficio, etc.) y márgenes.
 *
 * Cuando el número de líneas acumuladas alcanza el límite exacto de la hoja,
 * se genera automáticamente un Soft Page Break hacia la siguiente página,
 * garantizando que el texto termine limpiamente antes del pie de página.
 */

export interface PageBlock {
  block: Block;
  text: string;
  originalIndex: number;
  partIndex: number;
  totalParts: number;
  /**
   * Separador que había entre la parte anterior y esta (solo partIndex > 0).
   * '' = corte en un ajuste de línea suave; '\n' = corte justo en un Shift+Enter.
   * Permite re-unir las partes sin perder ni inventar texto.
   */
  joinPrev?: string;
}

export interface PageLayout {
  pageNumber: number;
  blocks: PageBlock[];
  heightUsedPx: number;
  linesUsed: number;
  maxLines: number;
}

export interface PaginationOptions {
  /** Altura útil en píxeles. */
  usableHeightPx: number;
  /** Ancho útil en píxeles (para estimar líneas). */
  usableWidthPx: number;
  /** Altura de línea en píxeles (line-height). */
  lineHeightPx: number;
  /** Caracteres aproximados por línea según el ancho. */
  charsPerLine: number;
  /**
   * Medidor DOM real. Si está presente, la paginación usa alturas reales en px
   * (fuente, tamaño, interlineado y estilos de bloque exactos) en lugar de la
   * estimación por caracteres. Es la única fuente de verdad del editor.
   */
  measurer?: BlockMeasurer | null;
  /** Alto real disponible para texto dentro de la hoja (px). */
  availableHeightPx?: number;
}

/** Borde de 1px arriba y abajo de la hoja física (reduce el área útil real). */
export const SHEET_BORDER_Y_PX = 2;

// ---------------------------------------------------------------------------
// Estimación de caracteres y líneas
// ---------------------------------------------------------------------------

/** Caracteres por línea según el ancho útil (calibrado a 16px fuente de lectura). */
export function estimateCharsPerLine(usableWidthPx: number): number {
  return Math.max(15, Math.floor(usableWidthPx / 9.2));
}

export const LINE_HEIGHT_PX = 28;
export const CONTENT_PADDING_Y_PX = 16; // 8px top + 8px bottom

/**
 * Calcula la capacidad máxima estricta de líneas para una hoja.
 * Descuenta el padding interno del área de contenido para garantizar que la última
 * línea quede con espacio de respiro y nunca colisione con el footer.
 */
export function getMaxLinesForGeometry(usableHeightPx: number, lineHeightPx: number = LINE_HEIGHT_PX): number {
  const availableHeight = Math.max(lineHeightPx, usableHeightPx - CONTENT_PADDING_Y_PX);
  return Math.max(1, Math.floor(availableHeight / lineHeightPx));
}

/**
 * Calcula cuántas líneas ocupa un bloque según su tipo, longitud de texto y espaciado.
 */
export function countBlockLines(block: Block, text: string, charsPerLine: number): number {
  if (block.type === 'pageBreak' || block.type === 'columnBreak') return 0;

  const rawLines = text.split('\n');
  let visualLines = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (line.length === 0) {
      visualLines += 1;
    } else {
      visualLines += Math.max(1, Math.ceil(line.length / charsPerLine));
    }
  }

  // Encabezados ocupan espacio vertical adicional equivalente a líneas
  if (block.type === 'heading1') {
    return visualLines + 1;
  }
  if (block.type === 'heading2') {
    return visualLines + 1;
  }
  if (block.type === 'quote') {
    return visualLines;
  }

  return Math.max(1, visualLines);
}

/**
 * Divide un texto en dos partes respetando un límite exacto de líneas.
 */
export function splitTextByLines(text: string, targetLines: number, charsPerLine: number): [string, string] {
  const idx = splitIndexByLines(text, targetLines, charsPerLine);
  return [text.slice(0, idx), text.slice(idx)];
}

/**
 * Offset exacto (sin recortar espacios) donde cortar `text` para que la primera
 * parte ocupe como máximo `targetLines` líneas estimadas. Solo se usa como
 * respaldo cuando no hay medidor DOM disponible.
 */
function splitIndexByLines(text: string, targetLines: number, charsPerLine: number): number {
  if (!text || targetLines <= 0) return 0;

  const paragraphs = text.split('\n');
  let currentLines = 0;
  let base = 0;

  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    const pLines = p.length === 0 ? 1 : Math.max(1, Math.ceil(p.length / charsPerLine));

    if (currentLines + pLines <= targetLines) {
      currentLines += pLines;
      base += p.length + 1; // +1 por el '\n'
      continue;
    }

    const remaining = targetLines - currentLines;
    if (remaining <= 0) return Math.min(base, text.length);

    // Dividir el párrafo por palabras respetando las líneas restantes
    const words = p.split(/(\s+)/);
    let currentWordLen = 0;
    let lineCount = 1;
    let acc = 0;
    for (const w of words) {
      if (currentWordLen + w.length > charsPerLine && currentWordLen > 0) {
        lineCount += 1;
        currentWordLen = w.length;
        if (lineCount > remaining) return base + acc;
      } else {
        currentWordLen += w.length;
      }
      acc += w.length;
    }
    return Math.min(base + p.length, text.length);
  }
  return text.length;
}

/** Construye las dos partes de un corte en `offset`, moviendo un '\n' de frontera a `joinPrev`. */
function cutAt(text: string, offset: number): { part1: string; part2: string; joinPrev: string } {
  let part1 = text.slice(0, offset);
  const part2 = text.slice(offset);
  let joinPrev = '';
  if (part1.endsWith('\n')) {
    part1 = part1.slice(0, -1);
    joinPrev = '\n';
  }
  return { part1, part2, joinPrev };
}

/** Asigna `totalParts` real a cada parte (todas las partes de un bloque comparten el total). */
function finalizeTotalParts(pages: PageLayout[]): PageLayout[] {
  const totals = new Map<string, number>();
  for (const p of pages) {
    for (const pb of p.blocks) {
      totals.set(pb.block.id, Math.max(totals.get(pb.block.id) ?? 0, pb.partIndex + 1));
    }
  }
  for (const p of pages) {
    for (const pb of p.blocks) pb.totalParts = totals.get(pb.block.id) ?? 1;
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Motor de paginación por MEDICIÓN REAL (fuente única de verdad)
// ---------------------------------------------------------------------------
function paginateMeasured(blocks: Block[], opts: PaginationOptions, measurer: BlockMeasurer): PageLayout[] {
  const available =
    opts.availableHeightPx ?? opts.usableHeightPx - CONTENT_PADDING_Y_PX - SHEET_BORDER_Y_PX;
  const lineHeightPx = opts.lineHeightPx;
  const maxLines = Math.max(1, Math.floor(available / lineHeightPx));
  const EPS = 0.5;

  const pages: PageLayout[] = [];
  let current: PageBlock[] = [];
  let used = 0;

  const flush = () => {
    pages.push({
      pageNumber: pages.length + 1,
      blocks: current,
      heightUsedPx: used,
      linesUsed: Math.round(used / lineHeightPx),
      maxLines,
    });
    current = [];
    used = 0;
  };

  interface Item {
    block: Block;
    text: string;
    originalIndex: number;
    partIndex: number;
    joinPrev: string;
  }
  const queue: Item[] = blocks.map((b, i) => ({
    block: b,
    text: b.text,
    originalIndex: i,
    partIndex: 0,
    joinPrev: '',
  }));

  const push = (it: Item, text: string, height: number) => {
    current.push({
      block: it.block,
      text,
      originalIndex: it.originalIndex,
      partIndex: it.partIndex,
      totalParts: it.partIndex + 1,
      joinPrev: it.partIndex > 0 ? it.joinPrev : undefined,
    });
    used += height;
  };

  let guard = 0;
  while (queue.length > 0) {
    if (++guard > 200000) break; // salvaguarda ante bucles inesperados
    const it = queue.shift()!;
    const { block, text } = it;

    // Salto de página manual (Ctrl+Enter)
    if (block.type === 'pageBreak') {
      flush();
      continue;
    }
    if (block.type === 'columnBreak') continue;
    if (block.pageBreakBefore && current.length > 0) flush();

    const h = measurer.blockHeight(block, text);

    // ¿Cabe completo?
    if (used + h <= available + EPS) {
      push(it, text, h);
      continue;
    }

    const remaining = available - used;
    const isHeading = block.type === 'heading1' || block.type === 'heading2';

    // 1. Si el bloque está vacío (Enter / salto de línea puro) y no cabe en el espacio restante:
    // pasa entero a la hoja siguiente.
    if (!text) {
      if (current.length > 0) {
        flush();
        queue.unshift(it);
        continue;
      }
      push(it, text, h);
      continue;
    }

    // 2. Los títulos no se parten: pasan enteros a la hoja siguiente.
    if (isHeading && current.length > 0) {
      flush();
      queue.unshift(it);
      continue;
    }

    // 3. Si en la página actual no queda espacio para al menos una línea útil:
    const minLineH = opts.lineHeightPx || 28;
    if (remaining < minLineH - EPS && current.length > 0) {
      flush();
      queue.unshift(it);
      continue;
    }

    // 4. Intentar dividir el bloque de texto
    const offset = measurer.splitOffset(block, text, remaining);

    if (offset > 0 && offset < text.length) {
      const { part1, part2, joinPrev } = cutAt(text, offset);
      push(it, part1, remaining);
      flush();
      queue.unshift({ ...it, text: part2, partIndex: it.partIndex + 1, joinPrev });
      continue;
    }

    if (offset <= 0) {
      if (current.length > 0) {
        // No cabe ninguna línea en esta hoja: enviar a la siguiente
        flush();
        queue.unshift(it);
        continue;
      }
      // Hoja vacía: forzar al menos la primera línea
      const firstLineCut = Math.max(1, measurer.splitOffset(block, text, minLineH));
      if (firstLineCut < text.length) {
        const { part1, part2, joinPrev } = cutAt(text, firstLineCut);
        push(it, part1, minLineH);
        flush();
        queue.unshift({ ...it, text: part2, partIndex: it.partIndex + 1, joinPrev });
        continue;
      }
    }

    // Si no se dividió pero excede el espacio restante: mover entero a la siguiente hoja
    if (used + h > available + EPS && current.length > 0) {
      flush();
      queue.unshift(it);
      continue;
    }

    push(it, text, h);
  }

  if (current.length > 0 || pages.length === 0) flush();
  return finalizeTotalParts(pages);
}

// ---------------------------------------------------------------------------
// Motor de paginación
// ---------------------------------------------------------------------------
export function paginateBlocks(
  blocks: Block[],
  opts: PaginationOptions,
): PageLayout[] {
  if (opts.measurer) {
    return paginateMeasured(blocks, opts, opts.measurer);
  }

  const { usableHeightPx, usableWidthPx, lineHeightPx } = opts;
  const charsPerLine = opts.charsPerLine > 0 ? opts.charsPerLine : estimateCharsPerLine(usableWidthPx);
  const maxLines = getMaxLinesForGeometry(usableHeightPx, lineHeightPx);

  const pages: PageLayout[] = [];
  let currentPageBlocks: PageBlock[] = [];
  let linesUsed = 0;

  const flushPage = () => {
    pages.push({
      pageNumber: pages.length + 1,
      blocks: currentPageBlocks,
      heightUsedPx: linesUsed * lineHeightPx,
      linesUsed,
      maxLines,
    });
    currentPageBlocks = [];
    linesUsed = 0;
  };

  interface WorkItem {
    block: Block;
    text: string;
    originalIndex: number;
    partIndex: number;
    joinPrev?: string;
  }

  const queue: WorkItem[] = blocks.map((b, idx) => ({
    block: b,
    text: b.text,
    originalIndex: idx,
    partIndex: 0,
  }));

  while (queue.length > 0) {
    const item = queue.shift()!;
    const { block, text, originalIndex, partIndex, joinPrev } = item;

    // Salto de página manual (Ctrl+Enter)
    if (block.type === 'pageBreak') {
      flushPage();
      continue;
    }

    if (block.pageBreakBefore && currentPageBlocks.length > 0) {
      flushPage();
    }

    const blockLines = countBlockLines(block, text, charsPerLine);

    // ¿Cabe completo en la página actual?
    if (linesUsed + blockLines <= maxLines) {
      currentPageBlocks.push({
        block,
        text,
        originalIndex,
        partIndex,
        totalParts: partIndex + 1,
        joinPrev: partIndex > 0 ? joinPrev ?? '' : undefined,
      });
      linesUsed += blockLines;
      continue;
    }

    // No cabe completo. Ver cuántas líneas quedan disponibles en la página actual
    const availableLines = maxLines - linesUsed;

    // Si la página actual ya no tiene espacio (availableLines <= 0) y ya tiene contenido,
    // enviar este bloque completo a la página siguiente.
    if (availableLines <= 0 && currentPageBlocks.length > 0) {
      flushPage();
      queue.unshift(item);
      continue;
    }

    // Si es un título o encabezado y no cabe completo, moverlo entero a la siguiente página
    if ((block.type === 'heading1' || block.type === 'heading2') && currentPageBlocks.length > 0) {
      flushPage();
      queue.unshift(item);
      continue;
    }

    // Dividir el bloque según las líneas disponibles (1 o más)
    const targetLines = Math.max(1, availableLines);
    const cutIndex = splitIndexByLines(text, targetLines, charsPerLine);

    if (cutIndex > 0 && cutIndex < text.length) {
      const cut = cutAt(text, cutIndex);
      const part1Lines = countBlockLines(block, cut.part1, charsPerLine);
      currentPageBlocks.push({
        block,
        text: cut.part1,
        originalIndex,
        partIndex,
        totalParts: partIndex + 2,
        joinPrev: partIndex > 0 ? joinPrev ?? '' : undefined,
      });
      linesUsed += part1Lines;
      flushPage();
      queue.unshift({
        block,
        text: cut.part2,
        originalIndex,
        partIndex: partIndex + 1,
        joinPrev: cut.joinPrev,
      });
    } else {
      if (currentPageBlocks.length > 0) {
        flushPage();
        queue.unshift(item);
      } else {
        currentPageBlocks.push({
          block,
          text,
          originalIndex,
          partIndex,
          totalParts: partIndex + 1,
          joinPrev: partIndex > 0 ? joinPrev ?? '' : undefined,
        });
        linesUsed += blockLines;
      }
    }
  }

  if (currentPageBlocks.length > 0 || pages.length === 0) {
    pages.push({
      pageNumber: pages.length + 1,
      blocks: currentPageBlocks,
      heightUsedPx: linesUsed * lineHeightPx,
      linesUsed,
      maxLines,
    });
  }

  return finalizeTotalParts(pages);
}

/**
 * Prepara las opciones de paginación desde SheetGeometry.
 */
export function buildPaginationOptions(
  geo: SheetGeometry,
  measurer?: BlockMeasurer | null,
  lineHeightPx: number = LINE_HEIGHT_PX,
): PaginationOptions {
  const contentWidthPx = Math.max(100, geo.usableWidthPx - 2);
  const availableHeightPx = Math.max(
    lineHeightPx,
    geo.usableHeightPx - CONTENT_PADDING_Y_PX - SHEET_BORDER_Y_PX
  );
  return {
    usableHeightPx: geo.usableHeightPx,
    usableWidthPx: contentWidthPx,
    lineHeightPx,
    charsPerLine: estimateCharsPerLine(contentWidthPx),
    measurer,
    availableHeightPx,
  };
}