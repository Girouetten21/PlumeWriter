import { Block, BlockAlign, BlockType, Entity } from '../../types';
import { newBlockId } from './blocks';
import { PageBlock, PageLayout } from './pagination';
import { EditorialFont, PaperTheme } from './editorThemes';
import type { SceneComment } from './sceneComments';

/** Extrae los IDs de entidades del Codex mencionadas en un texto plano */
export function extractMentionedEntityIds(text: string, entities: Entity[]): string[] {
  if (!text || entities.length === 0) return [];
  const found: string[] = [];
  const sortedEntities = [...entities].sort((a, b) => b.name.length - a.name.length);
  const namesPattern = sortedEntities
    .map((e) => e.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  if (!namesPattern) return [];

  const regex = new RegExp(`@(${namesPattern})(?=[\\s,.;:!?)\\]}<>"']|$)`, 'gi');
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const matchedName = m[1].toLowerCase();
    const entity = sortedEntities.find((en) => en.name.toLowerCase() === matchedName);
    if (entity && !found.includes(entity.id)) {
      found.push(entity.id);
    }
  }
  return found;
}

/** Sustituye campos dinámicos {{PAGE_NUMBER}}, {{TOTAL_PAGES}}, etc. */
export function resolveFields(text: string, pageNumber: number, totalPages: number): string {
  if (!text) return '';
  return text
    .replace(/{{PAGE_NUMBER}}/g, String(pageNumber))
    .replace(/{{TOTAL_PAGES}}/g, String(totalPages))
    .replace(/{{DATE}}/g, new Date().toLocaleDateString())
    .replace(/{{AUTHOR}}/g, 'Isekaiser')
    .replace(/{{FILENAME}}/g, 'manuscrito');
}

/** Devuelve las clases CSS según el tipo de bloque con contraste adaptado a cada paleta, alineación, tamaño e interlineado */
export function getBlockClass(
  type: BlockType,
  theme: PaperTheme = 'dark',
  align?: BlockAlign,
  fontSize: 'sm' | 'base' | 'lg' = 'base',
  lineSpacing: '1.0' | '1.5' | '2.0' = '1.5'
): string {
  let headingColor = 'text-[#F5EFE6] font-extrabold';
  let quoteColor = 'text-[#C5B8A8]';
  let paragraphColor = 'text-[#F3EDE4]';

  if (theme === 'dark') {
    headingColor = 'text-[#F5EFE6] font-extrabold';
    quoteColor = 'text-[#C5B8A8]';
    paragraphColor = 'text-[#F3EDE4]';
  } else if (theme === 'sepia') {
    headingColor = 'text-[#241609] font-extrabold';
    quoteColor = 'text-[#5C452D]';
    paragraphColor = 'text-[#2D1E10]';
  } else if (theme === 'emerald') {
    headingColor = 'text-[#F0FAF4] font-extrabold';
    quoteColor = 'text-[#A2D1B8]';
    paragraphColor = 'text-[#E5F3EB]';
  } else if (theme === 'obsidian') {
    headingColor = 'text-[#FFFFFF] font-extrabold';
    quoteColor = 'text-[#B0B0C0]';
    paragraphColor = 'text-[#EEEEF2]';
  } else if (theme === 'ivory') {
    headingColor = 'text-[#0F172A] font-extrabold';
    quoteColor = 'text-[#475569]';
    paragraphColor = 'text-[#1E293B]';
  } else if (theme === 'rose') {
    headingColor = 'text-[#2D161A] font-extrabold';
    quoteColor = 'text-[#704850]';
    paragraphColor = 'text-[#382226]';
  } else if (theme === 'nordic') {
    headingColor = 'text-[#ECEFF4] font-extrabold';
    quoteColor = 'text-[#88C0D0]';
    paragraphColor = 'text-[#E5E9F0]';
  } else if (theme === 'coffee') {
    headingColor = 'text-[#FFF8F2] font-extrabold';
    quoteColor = 'text-[#D1C3B4]';
    paragraphColor = 'text-[#F5EBE1]';
  }

  const alignClass =
    align === 'center'
      ? 'text-center'
      : align === 'right'
        ? 'text-right'
        : align === 'justify'
          ? 'text-justify'
          : 'text-left';

  // Tamaños de fuente dinámicos según el selector
  const pSize = fontSize === 'sm' ? 'text-sm' : fontSize === 'lg' ? 'text-lg' : 'text-base';
  const h1Size = fontSize === 'sm' ? 'text-xl' : fontSize === 'lg' ? 'text-3xl' : 'text-2xl';
  const h2Size = fontSize === 'sm' ? 'text-lg' : fontSize === 'lg' ? 'text-2xl' : 'text-xl';

  // Interlineado dinámico según el selector
  const pLeading = lineSpacing === '1.0' ? 'leading-[22px]' : lineSpacing === '2.0' ? 'leading-[36px]' : 'leading-[28px]';
  const h1Leading = lineSpacing === '1.0' ? 'leading-[28px]' : lineSpacing === '2.0' ? 'leading-[44px]' : 'leading-[36px]';
  const h2Leading = lineSpacing === '1.0' ? 'leading-[26px]' : lineSpacing === '2.0' ? 'leading-[40px]' : 'leading-[32px]';

  switch (type) {
    case 'heading1':
      return `editor-h1 ${h1Size} font-bold ${headingColor} ${h1Leading} my-1.5 outline-none ${alignClass}`;
    case 'heading2':
      return `editor-h2 ${h2Size} font-bold ${headingColor} ${h2Leading} my-1 outline-none ${alignClass}`;
    case 'quote':
      return `editor-quote ${pSize} italic ${quoteColor} border-l-4 border-[#C86D51] pl-4 py-1 my-0 ${pLeading} outline-none ${alignClass}`;
    case 'bulletList':
      return `editor-bullet relative pl-6 ${pSize} ${paragraphColor} my-0.5 ${pLeading} outline-none ${alignClass}`;
    case 'numberedList':
      return `editor-numbered relative pl-6 ${pSize} ${paragraphColor} my-0.5 ${pLeading} outline-none ${alignClass}`;
    case 'pageBreak':
      return `editor-pagebreak my-3 border-b-2 border-dashed border-[#C86D51]/50 text-center text-xs text-[#9E9287] py-1 select-none`;
    default:
      return `editor-p ${pSize} ${paragraphColor} ${pLeading} my-0 outline-none ${alignClass}`;
  }
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Detecta menciones "@Nombre" de entidades conocidas en un TEXTO YA ESCAPADO
 * (sin HTML) y las envuelve en un <span class="mention" ...>. El texto subyacente
 * ("@Nombre") se conserva plano para la extracción del DOM (innerText).
 */
export function detectMentions(escapedText: string, entities: Entity[]): string {
  if (!escapedText || entities.length === 0) return escapedText;

  // Ordenar entidades por longitud de nombre descendente para que coincidan primero nombres largos
  const sortedEntities = [...entities].sort((a, b) => b.name.length - a.name.length);
  const namesPattern = sortedEntities
    .map((e) => e.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');

  if (!namesPattern) return escapedText;

  const regex = new RegExp(`@(${namesPattern})(?=[\\s,.;:!?)\\]}<>"']|$)`, 'gi');

  return escapedText.replace(regex, (match, matchedName) => {
    const entity = sortedEntities.find(
      (en) => en.name.toLowerCase() === matchedName.toLowerCase()
    );
    if (!entity) return match;
    return `<span class="mention" contenteditable="false" data-entity-id="${entity.id}" data-mention-name="${escapeHtml(entity.name)}">@${escapeHtml(entity.name)}</span>`;
  });
}

/** Normaliza un bloque para su visualización (quita campos volátiles). */
export function toDisplay(raw: string): string {
  const clean = raw.replace(/\r/g, '');
  const normalized = clean.replace(/(^|\n)\s+$/g, '$1');
  return normalized.replace(/\n/g, '\n');
}

/** Extrae el texto visible completo de una selección, preservando chips @mención (contenteditable="false") y saltos entre bloques */
export function extractRangeSelectedText(sel: Selection | null): string {
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return '';
  const range = sel.getRangeAt(0);
  const fromSel = (sel.toString() || '').replace(/\u200B/g, '');
  const fragment = range.cloneContents();

  const walkText = (node: Node): string => {
    if (node.nodeType === 3) {
      return node.textContent || '';
    }
    if (node.nodeType === 1) {
      const el = node as Element;
      const tag = el.tagName?.toLowerCase();
      if (tag === 'br') return '\n';
      let inner = '';
      node.childNodes.forEach((child) => {
        inner += walkText(child);
      });
      if (tag === 'p' || tag === 'h1' || tag === 'h2' || tag === 'blockquote' || tag === 'div' || tag === 'li') {
        return inner + ' ';
      }
      return inner;
    }
    let inner = '';
    node.childNodes.forEach((child) => {
      inner += walkText(child);
    });
    return inner;
  };

  const cleanDom = walkText(fragment).replace(/\u200B/g, '').replace(/\s+/g, ' ').trim();
  const cleanSel = fromSel.replace(/\s+/g, ' ').trim();
  return cleanDom.length > cleanSel.length ? cleanDom : cleanSel || cleanDom;
}

/** Extrae en orden todos los data-block-id que intersectan el rango seleccionado (multipárrafo/multihoja) */
export function extractRangeBlockIds(sel: Selection | null): string[] {
  if (!sel || sel.isCollapsed || sel.rangeCount === 0 || typeof document === 'undefined') return [];
  const range = sel.getRangeAt(0);
  const startEl =
    range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement;
  const endEl =
    range.endContainer instanceof Element ? range.endContainer : range.endContainer.parentElement;

  const endBlock = endEl?.closest?.('[data-block-id]') as HTMLElement | null;
  const root =
    (startEl?.closest?.('[data-writing-workspace]') as HTMLElement | null) ||
    (startEl?.closest?.('[contenteditable]') as HTMLElement | null) ||
    document.body;

  const allBlocks = Array.from(root.querySelectorAll<HTMLElement>('[data-block-id]'));
  const ids: string[] = [];

  for (const el of allBlocks) {
    let intersects = false;
    try {
      intersects = range.intersectsNode(el);
    } catch {
      intersects = false;
    }
    if (!intersects) continue;

    // Evitar incluir un bloque final en cuyo offset 0 termina la selección sin caracteres elegidos
    if (el === endBlock && range.endOffset === 0) {
      const checkRange = document.createRange();
      try {
        checkRange.setStart(el, 0);
        checkRange.setEnd(range.endContainer, range.endOffset);
        if (checkRange.toString().length === 0) continue;
      } catch {
        // Si falla el rango auxiliar, conservamos la intersección normal
      }
    }

    const id = el.getAttribute('data-block-id');
    if (id && !ids.includes(id)) {
      ids.push(id);
    }
  }

  if (ids.length === 0) {
    const startBlockId = startEl?.closest?.('[data-block-id]')?.getAttribute('data-block-id');
    if (startBlockId) ids.push(startBlockId);
  }
  return ids;
}

function decodeHtmlWithRanges(raw: string): { visible: string; rawRanges: Array<[number, number]> } {
  let visible = '';
  const rawRanges: Array<[number, number]> = [];
  const ENTITY_MAP: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&#039;': "'",
    '&nbsp;': ' ',
  };

  let i = 0;
  while (i < raw.length) {
    if (raw[i] === '&') {
      const semi = raw.indexOf(';', i);
      if (semi !== -1 && semi - i <= 7) {
        const entity = raw.slice(i, semi + 1);
        const decoded = ENTITY_MAP[entity.toLowerCase()];
        if (decoded) {
          visible += decoded;
          rawRanges.push([i, semi + 1]);
          i = semi + 1;
          continue;
        }
      }
    }
    visible += raw[i];
    rawRanges.push([i, i + 1]);
    i += 1;
  }

  return { visible, rawRanges };
}

/** Aplica resaltado inline de comentarios editoriales sobre texto y @menciones sin alterar etiquetas HTML */
export function applyCommentHighlights(
  lineHtml: string,
  comments: SceneComment[],
  blockId: string,
  options?: { reviewMode?: boolean; focusedCommentId?: string | null }
): string {
  if (!lineHtml || !comments || comments.length === 0) return lineHtml;

  const reviewMode = options?.reviewMode ?? true;
  const focusedCommentId = options?.focusedCommentId ?? null;

  const activeComments = comments
    .filter((c) => {
      if (c.quotedText.trim().length === 0) return false;
      const matchesBlock =
        c.blockIds && c.blockIds.length > 0
          ? c.blockIds.includes(blockId)
          : !c.blockId || c.blockId === blockId;
      if (!matchesBlock) return false;
      if (focusedCommentId && c.id === focusedCommentId) return true;
      return reviewMode && !c.resolved;
    })
    .sort((a, b) => b.quotedText.length - a.quotedText.length);

  if (activeComments.length === 0) return lineHtml;

  interface HighlightToken {
    kind: 'plain' | 'mention' | 'marked' | 'tag';
    value: string;
    visible: string;
    rawRanges?: Array<[number, number]>;
    locked?: boolean;
  }

  const TOKEN_REGEX = /(<span class="mention"[\s\S]*?<\/span>|<[^>]+>)/g;
  let tokens: HighlightToken[] = lineHtml
    .split(TOKEN_REGEX)
    .filter((part) => part.length > 0)
    .map((part) => {
      if (part.startsWith('<span class="mention"')) {
        const innerText = decodeHtmlWithRanges(part.replace(/<[^>]+>/g, '')).visible;
        return { kind: 'mention', value: part, visible: innerText };
      }
      if (part.startsWith('<')) {
        return { kind: 'tag', value: part, visible: '' };
      }
      const { visible, rawRanges } = decodeHtmlWithRanges(part);
      return { kind: 'plain', value: part, visible, rawRanges };
    });

  for (const comment of activeComments) {
    const rawQuote = comment.quotedText.replace(/…$/, '').replace(/\s+/g, ' ').trim();
    if (rawQuote.length < 2) continue;

    // Construir texto visible continuo de la línea con offsets por token
    let fullVisible = '';
    const spans = tokens.map((tok) => {
      const start = fullVisible.length;
      fullVisible += tok.visible;
      return { tok, start, end: fullVisible.length };
    });

    if (!fullVisible) continue;

    // Buscar coincidencia continua (incluyendo @menciones) o coincidencia parcial en selecciones multipárrafo
    let matchStart = fullVisible.indexOf(rawQuote);
    let matchLen = rawQuote.length;

    if (matchStart === -1) {
      const lineTrimmed = fullVisible.replace(/\s+/g, ' ').trim();
      if (lineTrimmed.length >= 4 && rawQuote.includes(lineTrimmed)) {
        const firstNonSpace = fullVisible.search(/\S/);
        const lastNonSpace = fullVisible.search(/\S\s*$/);
        if (firstNonSpace >= 0 && lastNonSpace >= firstNonSpace) {
          matchStart = firstNonSpace;
          matchLen = lastNonSpace - firstNonSpace + 1;
        }
      }
    }

    // Bloque inicial de selección multipárrafo: un sufijo de esta línea coincide con el inicio de rawQuote
    if (matchStart === -1 && fullVisible.length >= 4) {
      for (let startIdx = 0; startIdx <= fullVisible.length - 4; startIdx += 1) {
        if (/\s/.test(fullVisible[startIdx])) continue;
        const tail = fullVisible.slice(startIdx).trimEnd();
        if (tail.length >= 4 && rawQuote.startsWith(tail)) {
          matchStart = startIdx;
          matchLen = fullVisible.length - startIdx;
          break;
        }
      }
    }

    // Bloque final de selección multipárrafo: un prefijo de esta línea coincide con el final de rawQuote
    if (matchStart === -1 && fullVisible.length >= 4) {
      for (let len = Math.min(fullVisible.length, rawQuote.length); len >= 4; len -= 1) {
        if (/\s/.test(fullVisible[len - 1])) continue;
        const head = fullVisible.slice(0, len).trimStart();
        if (head.length >= 4 && rawQuote.endsWith(head)) {
          matchStart = 0;
          matchLen = len;
          break;
        }
      }
    }

    if (matchStart === -1 || matchLen <= 0) continue;
    const matchEnd = matchStart + matchLen;

    const overlapsLocked = spans.some(
      (s) => s.tok.locked && s.end > matchStart && s.start < matchEnd
    );
    if (overlapsLocked) continue;

    const markClass =
      focusedCommentId && comment.id === focusedCommentId
        ? 'comment-highlight comment-highlight-flash'
        : 'comment-highlight';

    const nextTokens: HighlightToken[] = [];
    let markInnerHtml = '';
    let markVisible = '';
    let markEmitted = false;

    const flushMark = () => {
      if (markEmitted || !markInnerHtml) return;
      nextTokens.push({
        kind: 'marked',
        value: `<mark class="${markClass}" data-comment-id="${escapeHtml(comment.id)}" data-comment-category="${escapeHtml(comment.category)}">${markInnerHtml}</mark>`,
        visible: markVisible,
        locked: true,
      });
      markEmitted = true;
    };

    for (const span of spans) {
      const { tok, start, end } = span;
      if (end <= matchStart) {
        nextTokens.push(tok);
        continue;
      }
      if (start >= matchEnd) {
        flushMark();
        nextTokens.push(tok);
        continue;
      }

      if (tok.kind === 'plain' && tok.rawRanges) {
        const localStart = Math.max(0, matchStart - start);
        const localEnd = Math.min(tok.visible.length, matchEnd - start);

        if (localStart > 0) {
          const prefixRawEnd = tok.rawRanges[localStart][0];
          const prefixVal = tok.value.slice(0, prefixRawEnd);
          if (prefixVal) {
            const parsed = decodeHtmlWithRanges(prefixVal);
            nextTokens.push({
              kind: 'plain',
              value: prefixVal,
              visible: parsed.visible,
              rawRanges: parsed.rawRanges,
            });
          }
        }

        const midRawStart = localStart === 0 ? 0 : tok.rawRanges[localStart][0];
        const midRawEnd = localEnd === tok.visible.length ? tok.value.length : tok.rawRanges[localEnd - 1][1];
        markInnerHtml += tok.value.slice(midRawStart, midRawEnd);
        markVisible += tok.visible.slice(localStart, localEnd);

        if (localEnd < tok.visible.length) {
          flushMark();
          const suffixRawStart = tok.rawRanges[localEnd][0];
          const suffixVal = tok.value.slice(suffixRawStart);
          if (suffixVal) {
            const parsed = decodeHtmlWithRanges(suffixVal);
            nextTokens.push({
              kind: 'plain',
              value: suffixVal,
              visible: parsed.visible,
              rawRanges: parsed.rawRanges,
            });
          }
        }
      } else {
        // Mención completa o tag interno dentro del rango marcado
        markInnerHtml += tok.value;
        markVisible += tok.visible;
      }
    }
    flushMark();
    tokens = nextTokens;
  }

  return tokens.map((t) => t.value).join('');
}

/** Convierte los bloques de una página a HTML limpio (resaltando menciones, comentarios y prefijos de lista) */
export function renderBlocksHtml(
  pageBlocks: PageBlock[],
  entities: Entity[],
  theme: PaperTheme = 'dark',
  fontSize: 'sm' | 'base' | 'lg' = 'base',
  lineSpacing: '1.0' | '1.5' | '2.0' = '1.5',
  allBlocks?: Block[],
  comments?: SceneComment[],
  reviewMode = false,
  focusedCommentId?: string | null
): string {
  if (pageBlocks.length === 0) {
    return `<p class="${getBlockClass('paragraph', theme, 'left', fontSize, lineSpacing)}" data-block-id="${newBlockId()}" data-part-index="0"><br></p>`;
  }

  return pageBlocks
    .map((pb, i) => {
      const type = pb.block.type;
      const align = pb.block.align || 'left';
      const tag = type === 'heading1' ? 'h1' : type === 'heading2' ? 'h2' : type === 'quote' ? 'blockquote' : 'p';
      const className = getBlockClass(type, theme, align, fontSize, lineSpacing);
      const display = toDisplay(pb.text);
      // Dividir por líneas para reemplazar \n por <br>, y resaltar menciones y comentarios en cada línea.
      let content: string;
      if (!display) {
        content = '<br>';
      } else {
        content = display
          .split('\n')
          .map((line, lineIdx, arr) => {
            let lineHtml = detectMentions(escapeHtml(line), entities);
            if ((reviewMode || focusedCommentId) && comments && comments.length > 0) {
              lineHtml = applyCommentHighlights(lineHtml, comments, pb.block.id, {
                reviewMode,
                focusedCommentId,
              });
            }
            if (lineIdx < arr.length - 1) {
              return lineHtml + '<br>';
            }
            return lineHtml;
          })
          .join('');
        if (content === '') content = '<br>';
      }

      // Cálculo del número secuencial para numberedList
      let listNumberAttr = '';
      if (type === 'numberedList') {
        let listNumber = 1;
        if (allBlocks && allBlocks.length > 0) {
          const bIdx = allBlocks.findIndex((blk) => blk.id === pb.block.id);
          if (bIdx >= 0) {
            let count = 1;
            for (let k = bIdx - 1; k >= 0; k--) {
              if (allBlocks[k].type === 'numberedList') {
                count++;
              } else {
                break;
              }
            }
            listNumber = count;
          }
        } else {
          let count = 1;
          for (let k = i - 1; k >= 0; k--) {
            if (pageBlocks[k].block.type === 'numberedList') {
              count++;
            } else {
              break;
            }
          }
          listNumber = count;
        }
        listNumberAttr = ` data-list-number="${listNumber}"`;
      }

      const joinPrevAttr = pb.joinPrev !== undefined ? ` data-join-prev="${escapeHtml(pb.joinPrev)}"` : '';
      const prefix =
        type === 'pageBreak'
          ? `<span class="italic text-[10px] tracking-wider uppercase opacity-60">— Salto de Página —</span>`
          : '';

      return `<${tag} class="${className}" data-block-id="${pb.block.id}" data-block-type="${type}" data-block-align="${align}" data-part-index="${pb.partIndex}"${joinPrevAttr}${listNumberAttr} style="text-align: ${align || 'left'};">${prefix}${content}</${tag}>`;
    })
    .join('');
}

export interface RawDomEntry {
  id: string;
  type: BlockType;
  text: string;
  partIndex: number;
  align?: BlockAlign;
  joinPrev?: string;
}

/** Extrae las entradas de bloques desde el DOM de una página respetando párrafos y <br> */
export function extractPageEntriesFromDom(container: HTMLElement): RawDomEntry[] {
  const result: RawDomEntry[] = [];
  const children = Array.from(container.children) as HTMLElement[];

  if (children.length === 0) {
    const text = (container.innerText || '').replace(/\u200B/g, '').replace(/\r?\n$/, '');
    return [{ id: newBlockId(), type: 'paragraph', text, partIndex: 0, align: 'left' }];
  }

  for (const el of children) {
    const tagName = el.tagName.toLowerCase();
    let type: BlockType = (el.getAttribute('data-block-type') as BlockType) || 'paragraph';
    if (tagName === 'h1') type = 'heading1';
    else if (tagName === 'h2') type = 'heading2';
    else if (tagName === 'blockquote') type = 'quote';
    else if (el.classList.contains('editor-bullet')) type = 'bulletList';
    else if (el.classList.contains('editor-numbered')) type = 'numberedList';
    else if (el.classList.contains('editor-pagebreak')) type = 'pageBreak';

    const align = (el.getAttribute('data-block-align') as BlockAlign) || 'left';
    const id = el.getAttribute('data-block-id') || newBlockId();
    const partIndex = parseInt(el.getAttribute('data-part-index') || '0', 10);
    const joinPrev = el.getAttribute('data-join-prev') ?? undefined;
    // Extraer texto respetando saltos de línea internos
    let text = (el.innerText || '').replace(/\u200B/g, '').replace(/\r?\n$/, '');
    if (type === 'bulletList' && text.startsWith('•')) {
      text = text.slice(1).trimStart();
    } else if (type === 'numberedList' && /^\d+\.\s*/.test(text)) {
      text = text.replace(/^\d+\.\s*/, '');
    } else if (type === 'pageBreak') {
      text = '';
    }

    result.push({ id, type, text, partIndex, align, joinPrev });
  }

  return result;
}

/** Combina las entradas de todas las páginas en una lista unificada de Block[] sin corromper párrafos */
export function combineAllPagesIntoBlocks(allPageEntries: RawDomEntry[][]): Block[] {
  const flat = allPageEntries.flat();
  const blocksMap = new Map<string, Block>();
  const blocksOrder: string[] = [];

  for (const entry of flat) {
    // Solo es una continuación legítima si el bloque ya existe Y su partIndex es > 0 (bloque dividido entre páginas).
    // Si ya existe pero su partIndex es 0, es un bloque pegado o duplicado: se le asigna un nuevo ID único.
    const isContinuation = blocksMap.has(entry.id) && entry.partIndex > 0;
    const finalId = isContinuation ? entry.id : (blocksMap.has(entry.id) ? newBlockId() : entry.id);

    if (!blocksMap.has(finalId)) {
      blocksMap.set(finalId, {
        id: finalId,
        type: entry.type,
        text: entry.text,
        align: entry.align,
      });
      blocksOrder.push(finalId);
    } else {
      const existing = blocksMap.get(finalId)!;
      const separator = entry.joinPrev !== undefined ? entry.joinPrev : '';
      existing.text = existing.text + separator + entry.text;
    }
  }

  return blocksOrder.map((id) => blocksMap.get(id)!);
}

export interface CaretLocation {
  pageIndex: number;
  blockId: string;
  partIndex: number;
  childElementIndex: number;
  offset: number;
}

/** Obtiene la ubicación exacta del cursor en la página */
export function getCaretLocation(pageEl: HTMLElement, pageIndex: number): CaretLocation | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);

  let blockEl = range.startContainer.parentElement?.closest('[data-block-id]') as HTMLElement | null;
  if (!blockEl && (range.startContainer as HTMLElement).getAttribute?.('data-block-id')) {
    blockEl = range.startContainer as HTMLElement;
  }
  if (!blockEl && pageEl.contains(range.startContainer)) {
    blockEl = range.startContainer as HTMLElement;
  }
  if (!blockEl) return null;

  const blockId = blockEl.getAttribute?.('data-block-id') || '';
  const partIndex = parseInt(blockEl.getAttribute?.('data-part-index') || '0', 10);
  const childElementIndex = Array.from(pageEl.children).indexOf(blockEl);

  let offset = 0;
  try {
    const preRange = range.cloneRange();
    preRange.selectNodeContents(blockEl);
    preRange.setEnd(range.startContainer, range.startOffset);
    offset = preRange.toString().length;
    // Contar <br> como \n (consistente con innerText que usa \n para saltos de línea)
    const brs = preRange.cloneContents().querySelectorAll('br');
    offset += brs.length;
  } catch {
    offset = 0;
  }

  return { pageIndex, blockId, partIndex, childElementIndex, offset };
}

/** Restaura la posición del cursor de forma robusta y devuelve el elemento enfocado */
export function restoreCaretLocation(pageEls: Map<number, HTMLElement>, location: CaretLocation): HTMLElement | null {
  const { pageIndex, blockId, partIndex, childElementIndex, offset } = location;

  const targetPageEl = pageEls.get(pageIndex) || pageEls.get(0);
  if (targetPageEl) {
    targetPageEl.focus({ preventScroll: true });
  }

  // 1. Intentar encontrar por ID de bloque y partIndex
  if (blockId) {
    for (const [foundPageIdx, pageEl] of pageEls) {
      const el = pageEl.querySelector(`[data-block-id="${blockId}"][data-part-index="${partIndex}"]`) as HTMLElement;
      if (el) {
        const textLen = (el.innerText || '').replace(/\u200B/g, '').replace(/\r?\n$/, '').length;
        if (offset > textLen) {
          for (const [nextPageIdx, nextEl] of pageEls) {
            const nextPartEl = nextEl.querySelector(`[data-block-id="${blockId}"][data-part-index="${partIndex + 1}"]`) as HTMLElement;
            if (nextPartEl) {
              nextEl.focus({ preventScroll: true });
              const nextOffset = Math.max(0, offset - textLen);
              location.pageIndex = nextPageIdx;
              location.partIndex = partIndex + 1;
              location.offset = nextOffset;
              setCaretPositionInElement(nextPartEl, nextOffset);
              return nextPartEl;
            }
          }
        }
        if (foundPageIdx !== pageIndex) {
          pageEl.focus({ preventScroll: true });
          location.pageIndex = foundPageIdx;
        }
        setCaretPositionInElement(el, offset);
        return el;
      }
    }

    // Fallback: cualquier elemento con ese blockId (p. ej. cuando partIndex > 0 se retrajo a la hoja anterior)
    for (const [fallbackPageIdx, pageEl] of pageEls) {
      const el = pageEl.querySelector(`[data-block-id="${blockId}"]`) as HTMLElement;
      if (el) {
        pageEl.focus({ preventScroll: true });
        location.pageIndex = fallbackPageIdx;
        const textLen = (el.innerText || '').replace(/\u200B/g, '').replace(/\r?\n$/, '').length;
        const resolvedOffset = partIndex > 0 ? textLen : offset;
        location.partIndex = parseInt(el.getAttribute('data-part-index') || '0', 10);
        location.offset = resolvedOffset;
        setCaretPositionInElement(el, resolvedOffset);
        return el;
      }
    }
  }

  // 2. Si es un nuevo párrafo creado por Enter, buscar por índice de hijo en la página activa
  if (targetPageEl && targetPageEl.children.length > 0) {
    const idx = Math.min(Math.max(0, childElementIndex), targetPageEl.children.length - 1);
    const targetEl = targetPageEl.children[idx] as HTMLElement;
    if (targetEl) {
      setCaretPositionInElement(targetEl, offset);
      return targetEl;
    }
  }

  return null;
}

export function setCaretPositionInElement(element: HTMLElement, targetOffset: number) {
  const sel = window.getSelection();
  if (!sel) return;

  const range = document.createRange();
  let currentOffset = 0;
  let found = false;

  function traverse(node: Node) {
    if (found) return;

    // Si es un span de mención (contenteditable="false"), tratarlo como un nodo atómico indivisible
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (el.classList?.contains('mention') || el.getAttribute('contenteditable') === 'false') {
        const len = el.textContent?.length || 0;
        if (currentOffset + len >= targetOffset) {
          range.setStartAfter(node);
          range.collapse(true);
          found = true;
          return;
        }
        currentOffset += len;
        return; // No descender dentro de los hijos no editables
      }
    }

    if (node.nodeType === Node.TEXT_NODE) {
      const len = node.textContent?.length || 0;
      if (currentOffset + len >= targetOffset) {
        range.setStart(node, Math.min(targetOffset - currentOffset, len));
        range.collapse(true);
        found = true;
        return;
      }
      currentOffset += len;
    } else if (node.nodeType === Node.ELEMENT_NODE && (node as HTMLElement).tagName === 'BR') {
      // Un <br> equivale a un carácter \n (consistente con getCaretLocation)
      if (currentOffset + 1 >= targetOffset) {
        const brNode = node as ChildNode;
        range.setStart(
          node.parentNode!,
          Array.from(node.parentNode!.childNodes).indexOf(brNode)
        );
        range.collapse(true);
        found = true;
        return;
      }
      currentOffset += 1;
    } else {
      for (let i = 0; i < node.childNodes.length; i++) {
        traverse(node.childNodes[i]);
      }
    }
  }

  traverse(element);

  if (!found) {
    range.selectNodeContents(element);
    range.collapse(false);
  }

  sel.removeAllRanges();
  sel.addRange(range);
}

/**
 * Resumen de páginas para detectar cambios de ESTRUCTURA, FORMATO o ESTILOS.
 * Compara qué bloques están en cada página, sus tipos, alineaciones, tema, fuente, tamaño e interlineado.
 * Al excluir el texto plano en keystrokes continuos, el DOM NO destruye el cursor nativo
 * y solo se re-renderiza cuando hay cambios de formato, estilo o cuando el reflow divide bloques.
 */
export function getPagesSummary(
  pages: PageLayout[],
  theme: PaperTheme = 'dark',
  font: EditorialFont = 'lora',
  size: string = 'base',
  spacing: string = '1.5'
): string {
  const structure = pages
    .map((p) =>
      p.blocks
        .map(
          (b) =>
            `${b.block.id}:${b.block.type}:${b.block.align || 'left'}:${b.partIndex}:${b.totalParts}`
        )
        .join(',')
    )
    .join('|');
  return `${pages.length}__${structure}__${theme}__${font}__${size}__${spacing}`;
}

/**
 * Obtiene el rango del primer, último o carácter más cercano de la línea visual específica correspondiente a (clientX, clientY).
 */
export function getLineCaretRange(
  blockEl: HTMLElement,
  clientX: number,
  clientY: number
): Range | null {
  const blockRect = blockEl.getBoundingClientRect();
  const clampedY = Math.max(blockRect.top + 2, Math.min(blockRect.bottom - 2, clientY));

  // Inspección de los rectángulos de caracteres dentro del bloque
  const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT);
  let textNode: Text | null = null;
  const charRanges: { range: Range; rect: DOMRect; node: Text; offset: number }[] = [];

  const tempRange = document.createRange();

  while ((textNode = walker.nextNode() as Text | null)) {
    const textLen = textNode.textContent?.length || 0;
    for (let i = 0; i < textLen; i++) {
      try {
        tempRange.setStart(textNode, i);
        tempRange.setEnd(textNode, i + 1);
        const rects = tempRange.getClientRects();
        if (rects.length > 0) {
          charRanges.push({
            range: tempRange.cloneRange(),
            rect: rects[0],
            node: textNode,
            offset: i,
          });
        }
      } catch {
        // Ignorar rangos no medibles
      }
    }
  }

  if (charRanges.length === 0) {
    const fallback = document.createRange();
    fallback.selectNodeContents(blockEl);
    fallback.collapse(clientX < blockRect.left + blockRect.width / 2);
    return fallback;
  }

  // 1. Encontrar el carácter cuyo centro vertical está más cerca de clampedY
  let closestChar = charRanges[0];
  let minVertDist = Infinity;
  for (const c of charRanges) {
    const charMidY = (c.rect.top + c.rect.bottom) / 2;
    const dist = Math.abs(clampedY - charMidY);
    if (dist < minVertDist) {
      minVertDist = dist;
      closestChar = c;
    }
  }

  // 2. Filtrar únicamente los caracteres que pertenecen a la misma línea visual que closestChar
  const lineTop = closestChar.rect.top;
  const lineBottom = closestChar.rect.bottom;
  const lineHeight = Math.max(1, lineBottom - lineTop);
  const lineChars = charRanges.filter(
    (c) =>
      Math.abs(c.rect.top - lineTop) < lineHeight * 0.5 ||
      Math.abs(c.rect.bottom - lineBottom) < lineHeight * 0.5
  );

  if (lineChars.length === 0) {
    const fallback = document.createRange();
    fallback.selectNodeContents(blockEl);
    fallback.collapse(clientX < blockRect.left + blockRect.width / 2);
    return fallback;
  }

  // 3. Ordenar caracteres horizontalmente de izquierda a derecha
  lineChars.sort((a, b) => a.rect.left - b.rect.left);
  const firstChar = lineChars[0];
  const lastChar = lineChars[lineChars.length - 1];

  const lineLeft = firstChar.rect.left;
  const lineRight = lastChar.rect.right;

  const res = document.createRange();

  // Si el clic es a la izquierda del inicio del texto de esta línea (margen izquierdo)
  if (clientX <= lineLeft + 2) {
    res.setStart(firstChar.node, firstChar.offset);
    res.collapse(true);
    return res;
  }

  // Si el clic es a la derecha del fin del texto de esta línea (margen derecho o espacio libre)
  if (clientX >= lineRight - 2) {
    const isLastCharOfBlock = lastChar === charRanges[charRanges.length - 1];
    const text = lastChar.node.textContent || '';
    const maxOffset = text.length;

    if (isLastCharOfBlock) {
      // Es la última línea del bloque / párrafo -> situar al final absoluto del texto
      res.setStart(lastChar.node, Math.min(lastChar.offset + 1, maxOffset));
      res.collapse(true);
      return res;
    }

    // Es una línea intermedia que continúa en la siguiente línea:
    // Si lastChar es un espacio (el espacio de separación que hace wrap),
    // situamos el cursor en lastChar.offset (antes del espacio, al final de la palabra de esta línea)
    // para evitar que el navegador lo represente al inicio de la línea siguiente.
    if (lastChar.offset < text.length && /\s/.test(text[lastChar.offset])) {
      res.setStart(lastChar.node, lastChar.offset);
      res.collapse(true);
      return res;
    }

    // Si el carácter siguiente en el textNode es un espacio, lastChar.offset + 1 es antes del espacio (final de línea)
    if (lastChar.offset + 1 < text.length && /\s/.test(text[lastChar.offset + 1])) {
      res.setStart(lastChar.node, lastChar.offset + 1);
      res.collapse(true);
      return res;
    }

    // Si no hay espacio explícito, situar antes del wrap point
    res.setStart(lastChar.node, lastChar.offset);
    res.collapse(true);
    return res;
  }

  // Si el clic está dentro del texto de la línea: buscar el carácter más cercano
  let bestChar = firstChar;
  let minDistance = Infinity;
  for (const c of lineChars) {
    const charMidX = (c.rect.left + c.rect.right) / 2;
    const dist = Math.abs(clientX - charMidX);
    if (dist < minDistance) {
      minDistance = dist;
      bestChar = c;
    }
  }

  const charMidX = (bestChar.rect.left + bestChar.rect.right) / 2;
  const maxOffset = bestChar.node.textContent?.length || (bestChar.offset + 1);
  if (clientX < charMidX) {
    res.setStart(bestChar.node, bestChar.offset);
  } else {
    res.setStart(bestChar.node, Math.min(bestChar.offset + 1, maxOffset));
  }
  res.collapse(true);
  return res;
}

/**
 * Posiciona inteligentemente el cursor en la línea visual y margen correspondiente a (clientX, clientY)
 */
export function setCaretFromPoint(clientX: number, clientY: number, pageContentEl: HTMLElement) {
  const blocks = Array.from(pageContentEl.querySelectorAll<HTMLElement>('[data-block-id]'));
  if (blocks.length === 0) {
    const fallback = document.createRange();
    fallback.selectNodeContents(pageContentEl);
    fallback.collapse(false);
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(fallback);
    }
    return;
  }

  let bestBlock = blocks[0];
  let minDistance = Infinity;

  for (const block of blocks) {
    const rect = block.getBoundingClientRect();
    let distance = 0;
    if (clientY < rect.top) {
      distance = rect.top - clientY;
    } else if (clientY > rect.bottom) {
      distance = clientY - rect.bottom;
    } else {
      distance = 0;
      bestBlock = block;
      break;
    }
    if (distance < minDistance) {
      minDistance = distance;
      bestBlock = block;
    }
  }

  const range = getLineCaretRange(bestBlock, clientX, clientY);
  if (range) {
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }
}

/**
 * Desplaza suavemente el viewport hacia la hoja o hacia la posición del cursor
 */
export function scrollCaretIntoView(
  pageIndex: number,
  targetEl?: HTMLElement | null,
  align: 'start' | 'cursor' = 'start',
  behavior: ScrollBehavior = 'smooth',
  isTypewriter = false
) {
  requestAnimationFrame(() => {
    const sheetWrapper = document.getElementById(`sheet-wrapper-${pageIndex}`);
    if (!sheetWrapper) return;

    const scrollParent = sheetWrapper.closest('main') || document.querySelector('main');
    if (!scrollParent) {
      targetEl?.scrollIntoView({ behavior, block: align === 'start' ? 'start' : 'nearest' });
      return;
    }

    const parentRect = scrollParent.getBoundingClientRect();
    const currentScrollTop = scrollParent.scrollTop;

    if (align === 'start' || !targetEl) {
      // Avanzar de página: Alinear el inicio de la nueva hoja cómodamente en el viewport
      const sheetRect = sheetWrapper.getBoundingClientRect();
      const targetScrollTop = currentScrollTop + (sheetRect.top - parentRect.top) - 20;

      scrollParent.scrollTo({
        top: Math.max(0, targetScrollTop),
        behavior,
      });
      return;
    }

    // Retroceder de página / cursor: Alinear el viewport exactamente donde está el cursor
    let caretTopInViewport: number | null = null;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      try {
        const range = sel.getRangeAt(0);
        const rects = range.getClientRects();
        if (rects.length > 0 && rects[0].top > 0) {
          caretTopInViewport = rects[0].top;
        } else {
          const boundRect = range.getBoundingClientRect();
          if (boundRect && boundRect.top > 0) {
            caretTopInViewport = boundRect.top;
          }
        }
      } catch {
        /* ignore */
      }
    }

    if (caretTopInViewport === null) {
      const elRect = targetEl.getBoundingClientRect();
      caretTopInViewport = elRect.top + 14;
    }

    // Typewriter mode centra la línea al ~48% de la pantalla; el modo estándar usa ~70%
    const desiredRatio = isTypewriter ? 0.48 : 0.7;
    const desiredViewportTop = parentRect.top + parentRect.height * desiredRatio;
    const delta = caretTopInViewport - desiredViewportTop;

    // En modo typewriter, si la desviación es menor a 14px (media línea), no forzar scroll
    // para evitar temblores ("efecto sube y baja") al escribir letras continuas
    if (isTypewriter && Math.abs(delta) < 14) {
      return;
    }

    const targetScrollTop = currentScrollTop + delta;

    scrollParent.scrollTo({
      top: Math.max(0, targetScrollTop),
      behavior: isTypewriter ? 'auto' : behavior,
    });
  });
}

/** Extractor de bloques pegados desde el portapapeles (HTML estructurado o texto plano) */
export function extractPastedItems(
  clipboardData: DataTransfer
): { type: BlockType; text: string; align?: BlockAlign }[] {
  const html = clipboardData.getData('text/html');
  const text = clipboardData.getData('text/plain');

  if (html) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');

      // 1. Bloques de Isekaiser con data-block-id o data-block-type
      const editorBlocks = Array.from(doc.querySelectorAll<HTMLElement>('[data-block-id], [data-block-type]'));
      if (editorBlocks.length > 0) {
        const topLevel = editorBlocks.filter(
          (el) => !editorBlocks.some((other) => other !== el && other.contains(el))
        );
        if (topLevel.length > 0) {
          return topLevel.map((el) => {
            let type = (el.getAttribute('data-block-type') as BlockType) || 'paragraph';
            const tagName = el.tagName.toLowerCase();
            if (tagName === 'h1') type = 'heading1';
            else if (tagName === 'h2') type = 'heading2';
            else if (tagName === 'blockquote') type = 'quote';
            else if (el.classList.contains('editor-bullet')) type = 'bulletList';
            else if (el.classList.contains('editor-numbered')) type = 'numberedList';

            const align = (el.getAttribute('data-block-align') as BlockAlign) || 'left';
            let lineText = (el.innerText || el.textContent || '').replace(/\u200B/g, '').replace(/\r?\n$/, '');
            if (type === 'bulletList' && lineText.startsWith('•')) {
              lineText = lineText.slice(1).trimStart();
            } else if (type === 'numberedList' && /^\d+\.\s*/.test(lineText)) {
              lineText = lineText.replace(/^\d+\.\s*/, '');
            }
            return { type, text: lineText, align };
          });
        }
      }

      // 2. Elementos semánticos estándar (p, h1, h2, h3, blockquote, li)
      const semanticElements = Array.from(
        doc.querySelectorAll<HTMLElement>('p, h1, h2, h3, h4, h5, h6, blockquote, li')
      );
      if (semanticElements.length > 0) {
        const topSemantic = semanticElements.filter(
          (el) => !semanticElements.some((other) => other !== el && other.contains(el))
        );
        if (topSemantic.length > 0) {
          return topSemantic.map((el) => {
            const tagName = el.tagName.toLowerCase();
            let type: BlockType = 'paragraph';
            if (tagName === 'h1') type = 'heading1';
            else if (tagName === 'h2' || tagName === 'h3') type = 'heading2';
            else if (tagName === 'blockquote') type = 'quote';
            else if (tagName === 'li') {
              type = el.parentElement?.tagName.toLowerCase() === 'ol' ? 'numberedList' : 'bulletList';
            }
            const cleanText = (el.innerText || el.textContent || '').replace(/\u200B/g, '').replace(/\r?\n$/, '');
            return { type, text: cleanText, align: 'left' };
          });
        }
      }
    } catch {
      // Continuar con fallback a texto plano
    }
  }

  // 3. Fallback a texto plano
  if (text) {
    const rawLines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    return rawLines.map((line) => ({
      type: 'paragraph' as BlockType,
      text: line.replace(/\u200B/g, ''),
      align: 'left' as BlockAlign,
    }));
  }

  return [];
}

