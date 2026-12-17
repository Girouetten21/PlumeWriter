import { Block, BlockAlign, BlockType } from '../../types';

/**
 * UTILIDADES DE BLOQUES — Isekaiser
 * =============================================================================
 * Funciones para crear, convertir y medir bloques de contenido del manuscrito.
 * El contenido de una escena se modela como `Block[]`; `content` (string) es
 * una vista derivada para compatibilidad con búsqueda, word count y exportación.
 */

let blockCounter = 0;
/** Genera un id único para un bloque. */
export function newBlockId(): string {
  blockCounter += 1;
  return `blk-${Date.now()}-${blockCounter}`;
}

/** Crea un bloque con valores por defecto. Si se pasa customId se usa directamente. */
export function makeBlock(type: BlockType = 'paragraph', text = '', align: BlockAlign = 'left', customId?: string): Block {
  return { id: customId || newBlockId(), type, text, align };
}

/** Convierte bloques a texto plano (join con doble salto de línea). */
export function blocksToText(blocks: Block[]): string {
  return blocks
    .filter((b) => b.type !== 'pageBreak' && b.type !== 'columnBreak')
    .map((b) => {
      if (b.type === 'bulletList') return `• ${b.text}`;
      if (b.type === 'numberedList') return `1. ${b.text}`;
      return b.text;
    })
    .join('\n\n')
    .trim();
}

/** Divide texto plano en bloques (por líneas en blanco o saltos de línea → párrafos independientes con IDs estables). */
export function textToBlocks(text: string, sceneId = 'default'): Block[] {
  const clean = text.replace(/\r/g, '');
  if (!clean.trim()) return [makeBlock('paragraph', '', 'left', `blk-${sceneId}-0`)];

  // Si contiene doble salto de línea entre párrafos
  const paragraphs = clean.split(/\n\s*\n/);
  if (paragraphs.length > 1) {
    return paragraphs.map((p, idx) => makeBlock('paragraph', p.trim(), 'left', `blk-${sceneId}-${idx}`));
  }

  // Si tiene saltos de línea individuales, dividir por líneas
  const lines = clean.split('\n');
  if (lines.length > 1) {
    return lines.map((line, idx) => makeBlock('paragraph', line, 'left', `blk-${sceneId}-${idx}`));
  }

  return [makeBlock('paragraph', clean, 'left', `blk-${sceneId}-0`)];
}

/** Cuenta las palabras de una lista de bloques. */
export function countWords(blocks: Block[]): number {
  return blocks.reduce((acc, b) => {
    if (b.type === 'pageBreak' || b.type === 'columnBreak') return acc;
    const words = b.text.trim() ? b.text.trim().split(/\s+/).length : 0;
    return acc + words;
  }, 0);
}

/** Normaliza bloques separando líneas embebidas para que cada línea/párrafo sea un bloque independiente */
export function normalizeBlocks(blocks: Block[], sceneId = 'default'): Block[] {
  const result: Block[] = [];
  let subIndex = 0;
  for (const b of blocks) {
    if (b.type === 'pageBreak' || b.type === 'columnBreak') {
      result.push(b);
      continue;
    }
    if (b.text.includes('\n')) {
      const subLines = b.text.split('\n');
      for (const line of subLines) {
        subIndex += 1;
        result.push({
          id: `${b.id}-sub-${subIndex}`,
          type: b.type,
          text: line,
          align: b.align,
        });
      }
    } else {
      result.push(b);
    }
  }
  return result.length > 0 ? result : [makeBlock('paragraph', '', 'left', `blk-${sceneId}-0`)];
}

/** Migra una escena antigua (solo `content`) a bloques o normaliza los existentes con IDs estables. */
export function ensureBlocks(content: string, existing?: Block[], sceneId = 'default'): Block[] {
  if (existing && existing.length > 0) {
    // Si contiene bloques con saltos de línea embebidos, normalizarlos
    const hasEmbeddedNewlines = existing.some((b) => b.text.includes('\n'));
    if (hasEmbeddedNewlines) {
      return normalizeBlocks(existing, sceneId);
    }
    return existing;
  }
  return textToBlocks(content, sceneId);
}

/** Aplica un cambio a un bloque concreto y devuelve una nueva lista. */
export function updateBlock(blocks: Block[], id: string, patch: Partial<Block>): Block[] {
  return blocks.map((b) => (b.id === id ? { ...b, ...patch } : b));
}

/** Inserta un bloque tras el bloque con `afterId` (o al final si es null). */
export function insertBlockAfter(blocks: Block[], afterId: string | null, block: Block): Block[] {
  if (afterId === null) return [...blocks, block];
  const idx = blocks.findIndex((b) => b.id === afterId);
  if (idx === -1) return [...blocks, block];
  const next = [...blocks];
  next.splice(idx + 1, 0, block);
  return next;
}

/** Elimina un bloque por id. */
export function removeBlock(blocks: Block[], id: string): Block[] {
  return blocks.filter((b) => b.id !== id);
}

/**
 * Aplica un formato de bloque (H1, H2, Cita, Listas, Párrafo) a un conjunto
 * explícito de bloques identificados por sus IDs.
 *
 * Esta función NO lee del DOM ni de window.getSelection(). Recibe directamente
 * los IDs de los bloques que deben ser formateados, lo que permite ser llamada
 * desde un ref imperativo sin preocuparse por la pérdida de foco al hacer clic
 * en la barra de herramientas.
 */
export function applyBlockFormat(
  blocks: Block[],
  targetBlockIds: string[],
  newType: BlockType
): Block[] {
  if (targetBlockIds.length === 0) return blocks;

  const targetIds = new Set<string>(targetBlockIds);

  return blocks.map((b) => {
    if (!targetIds.has(b.id)) return b;

    // Resetear a párrafo normal
    if (newType === 'paragraph') {
      return { ...b, type: 'paragraph', align: 'left' };
    }

    // Toggle: si ya es del mismo tipo, revertir a párrafo
    if (b.type === newType) {
      return { ...b, type: 'paragraph' };
    }

    return { ...b, type: newType };
  });
}

/**
 * Aplica alineación a un conjunto explícito de bloques identificados por IDs.
 */
export function applyBlockAlignment(
  blocks: Block[],
  targetBlockIds: string[],
  align: BlockAlign
): Block[] {
  if (targetBlockIds.length === 0) return blocks;
  const targetIds = new Set<string>(targetBlockIds);
  return blocks.map((b) => (targetIds.has(b.id) ? { ...b, align } : b));
}