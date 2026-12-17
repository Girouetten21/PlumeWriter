import { Entity, EntityType } from '../../types';

/**
 * UTILIDADES DE MENCIONES — Isekaiser
 * ====================================
 * Las menciones "@Nombre" se escriben como texto plano dentro de los bloques
 * (campo `text`). En el DOM se resaltan envueltas en un <span class="mention"
 * data-entity-id="...">. Este módulo concentra la lógica de detección y
 * agrupación para reutilizarla en el editor y en el inspector contextual.
 */

export const MENTION_REGEX = /@([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 _'-]*)/g;

/** Etiquetas de tipo para el menú de menciones y el inspector. */
export const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  character: 'Characters',
  location: 'Locations',
  artifact: 'Artifacts',
  faction: 'Factions',
  magic_system: 'Magic Systems',
};

/** Orden de presentación en el menú de menciones. */
export const ENTITY_TYPE_ORDER: EntityType[] = [
  'character',
  'location',
  'artifact',
  'faction',
  'magic_system',
];

/** Extrae el nombre cortado de una mención a partir de una query "@Manuel". */
export function extractMentionQuery(text: string, caretOffset: number, entities?: Entity[]): string | null {
  const before = text.slice(0, caretOffset);
  const atIndex = before.lastIndexOf('@');
  if (atIndex === -1) return null;
  // El '@' debe estar al inicio o precedido por un espacio
  if (atIndex > 0 && !/\s/.test(before[atIndex - 1])) return null;
  const afterAt = before.slice(atIndex + 1);

  // Si contiene saltos de línea o caracteres de puntuación, no es una query activa
  if (/[\n\r\t.,;:!?()[\]{}"'\\/]/.test(afterAt)) return null;
  // No permitir que empiece por espacio ni tenga espacios múltiples consecutivos
  if (afterAt.startsWith(' ') || /\s{2,}/.test(afterAt)) return null;
  // Solo caracteres válidos de nombre/query
  if (!/^[A-Za-zÀ-ÿ0-9 _'-]*$/.test(afterAt)) return null;

  // Si ya coincide con una entidad completada seguida de espacio, no es una query activa
  if (entities && entities.length > 0) {
    const isCompleted = entities.some(
      (e) => afterAt.toLowerCase().startsWith(e.name.toLowerCase() + ' ')
    );
    if (isCompleted) return null;
  }

  return afterAt;
}

/** Devuelve true si el caracter en `text[pos]` pertenece a una mención en curso. */
export function isInsideMention(text: string, caretOffset: number, entities?: Entity[]): boolean {
  return extractMentionQuery(text, caretOffset, entities) !== null;
}

/**
 * Obtiene el bloque (bloqueId) y el offset del cursor dentro del texto plano de
 * un bloque. Útil para insertar menciones programáticamente.
 * Se asume que el cursor está en el contentEditable y dentro de un [data-block-id].
 */
export function resolveCaretBlock(): { blockId: string; offset: number } | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const el = range.startContainer.parentElement?.closest('[data-block-id]') as HTMLElement | null;
  if (!el) return null;
  const blockId = el.getAttribute('data-block-id');
  if (!blockId) return null;

  // Offset dentro del texto puro del bloque (conteo de <br> como \n).
  let offset = 0;
  try {
    const pre = range.cloneRange();
    pre.selectNodeContents(el);
    pre.setEnd(range.startContainer, range.startOffset);
    offset = pre.toString().length;
    const brs = pre.cloneContents().querySelectorAll('br');
    offset += brs.length;
  } catch {
    offset = 0;
  }
  return { blockId, offset };
}

/** Agrupa entidades por tipo (para el menú @ y el inspector). */
export function groupEntitiesByType(entities: Entity[]): Map<EntityType, Entity[]> {
  const map = new Map<EntityType, Entity[]>();
  for (const type of ENTITY_TYPE_ORDER) map.set(type, []);
  for (const e of entities) {
    const existing = map.get(e.type);
    if (existing) existing.push(e);
  }
  return map;
}