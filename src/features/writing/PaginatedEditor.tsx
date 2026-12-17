import React, { useRef, useState, useEffect, useCallback, useMemo, Suspense, forwardRef, useImperativeHandle } from 'react';
import { Block, Entity, EntityType, LayoutConfig, BlockType, BlockAlign } from '../../types';
import { User, MapPin, Shield, Wand2, Sparkles, Hash, Check, MessageSquarePlus, PanelRight } from 'lucide-react';
import { computeGeometry, getPageSize, DEFAULT_MARGINS } from './geometry';
import { makeBlock, insertBlockAfter, newBlockId, applyBlockFormat, applyBlockAlignment } from './blocks';
import { paginateBlocks, buildPaginationOptions, PageLayout, PageBlock, estimateCharsPerLine } from './pagination';
import { createBlockMeasurer } from './measure';
import {
  MENTION_REGEX,
  extractMentionQuery,
  isInsideMention,
  groupEntitiesByType,
  ENTITY_TYPE_LABELS,
  ENTITY_TYPE_ORDER,
} from './mentionUtils';
import { MentionPopover } from './MentionPopover';
import { useSettingsStore } from '../../stores/useSettings';
import { useTranslation } from '../../i18n/translations';
import type { CommentCategory, SceneComment } from './sceneComments';

/** Menú @ de autocompletado retrasado (lazy import). */
const MentionMenu = React.lazy(() => import('../../components/MentionMenu'));

/**
 * EDITOR PAGINADO — Motor de lienzo de hojas estilo MS Word (Isekaiser)
 * =============================================================================
 * Experiencia idéntica a Microsoft Word:
 *  - Margen superior e inferior dedicados que aíslan el Header y Footer del área útil editable.
 *  - Salto de página automático y predecible al alcanzar el límite de líneas útiles de la hoja.
 *  - Soporte de saltos de línea (Enter), sin saltos del cursor a líneas anteriores.
 *  - Selección multilínea nativa.
 *  - Saltos duros con Ctrl+Enter.
 */

/** Iconos de lucide por tipo de codex, para el menú de menciones y el inspector. */
const MENTION_TYPE_ICONS: Record<EntityType, React.ReactNode> = {
  character: <User className="w-3 h-3" />,
  location: <MapPin className="w-3 h-3" />,
  artifact: <Shield className="w-3 h-3" />,
  faction: <Wand2 className="w-3 h-3" />,
  magic_system: <Sparkles className="w-3 h-3" />,
};
// Reserve: Hash para futuros "Keywords".
import {
  PaperTheme,
  EditorialFont,
  CanvasSpread,
  EditorFormatState,
  EditorHandle,
  THEME_STYLES,
  FONT_CLASSES,
  FONT_SIZE_STEPS,
} from './editorThemes';
import {
  extractMentionedEntityIds,
  resolveFields,
  getBlockClass,
  escapeHtml,
  detectMentions,
  toDisplay,
  renderBlocksHtml,
  RawDomEntry,
  extractPageEntriesFromDom,
  combineAllPagesIntoBlocks,
  CaretLocation,
  getCaretLocation,
  restoreCaretLocation,
  setCaretPositionInElement,
  getPagesSummary,
  getLineCaretRange,
  setCaretFromPoint,
  scrollCaretIntoView,
  extractPastedItems,
  extractRangeSelectedText,
  extractRangeBlockIds,
} from './editorDomUtils';

export {
  type PaperTheme,
  type EditorialFont,
  type CanvasSpread,
  type EditorFormatState,
  type EditorHandle,
  THEME_STYLES,
  FONT_CLASSES,
};

interface PaginatedEditorProps {
  sceneId?: string;
  blocks: Block[];
  entities: Entity[];
  layout: LayoutConfig;
  onChange: (blocks: Block[]) => void;
  onMentionClick?: (entity: Entity) => void;
  onOpenCodex?: (entity: Entity) => void;
  onCreateEntity?: (name: string, type: EntityType) => void;
  canvasView?: 'print' | 'web';
  canvasSpread?: CanvasSpread;
  paperTheme?: PaperTheme;
  customTextColor?: string;
  fontFamily?: EditorialFont;
  fontSize?: 'sm' | 'base' | 'lg';
  lineSpacing?: '1.0' | '1.5' | '2.0';
  isTypewriterMode?: boolean;
  hideWhiteSpace?: boolean;
  activeBlockId?: string;
  onActiveBlockChange?: (blockId: string) => void;
  onSelectionStatsChange?: (stats: { words: number; chars: number; text: string }) => void;
  /** Notifica los formatos activos (negrita, cursiva, tamaño, alineación, tipo de bloque) en tiempo real. */
  onFormatStateChange?: (state: EditorFormatState) => void;
  /** Notifica la página/hoja activa y las entidades mencionadas en ella. */
  onActivePageChange?: (info: {
    pageIndex: number;
    mentionedEntityIds: string[];
    /** id del primer bloque visible de la página (ancla para anotaciones manuales). */
    anchorBlockId: string | null;
  }) => void;
  /** Notifica cuando las páginas paginadas cambian (para el panel de miniaturas). */
  onPagesChange?: (pages: PageLayout[]) => void;
  /** Comentarios de revisión de la escena actual */
  comments?: SceneComment[];
  /** Activa el resaltado de frases comentadas y popover al pasar el mouse (Modo Editor) */
  reviewMode?: boolean;
  /** Notifica cuando el usuario selecciona texto dentro de un bloque para comentar */
  onSelectionCaptured?: (selection: { text: string; blockId?: string; blockIds?: string[] }) => void;
  /** Dispara el flujo para crear comentario desde la píldora flotante sobre la selección */
  onCommentSelection?: (payload: { text: string; blockId?: string; blockIds?: string[] }) => void;
  /** Marca un comentario como resuelto desde el hover popover */
  onResolveComment?: (commentId: string) => void;
  /** Abre la pestaña de comentarios en el panel derecho */
  onOpenCommentsPanel?: () => void;
  /** Comentario enfocado brevemente al hacer clic desde el panel derecho */
  focusedCommentId?: string | null;
}

const DEFAULT_EMPTY_BLOCKS: Block[] = [makeBlock('paragraph', '')];

// Persiste el historial Undo/Redo por escena fuera del ciclo de montaje del componente
// para que Ctrl+Z / Ctrl+Y siga funcionando tras navegar a Codex, Grafo o Timeline.
const sceneUndoHistoryCache = new Map<string, { undo: Block[][]; redo: Block[][] }>();

export const PaginatedEditor = forwardRef<EditorHandle, PaginatedEditorProps>(function PaginatedEditor({
  sceneId,
  blocks,
  entities,
  layout,
  onChange,
  onMentionClick,
  onOpenCodex,
  onCreateEntity,
  canvasView = 'print',
  canvasSpread = 'single',
  paperTheme = 'sepia',
  customTextColor = 'default',
  fontFamily = 'lora',
  fontSize = 'base',
  lineSpacing = '1.5',
  isTypewriterMode = false,
  hideWhiteSpace = false,
  activeBlockId,
  onActiveBlockChange,
  onSelectionStatsChange,
  onFormatStateChange,
  onActivePageChange,
  onPagesChange,
  comments = [],
  reviewMode = false,
  onSelectionCaptured,
  onCommentSelection,
  onResolveComment,
  onOpenCommentsPanel,
  focusedCommentId = null,
}, ref) {
  const language = useSettingsStore((s) => s.settings.language);
  const { t } = useTranslation();
  const safeBlocks = useMemo(() => {
    return blocks && blocks.length > 0 ? blocks : DEFAULT_EMPTY_BLOCKS;
  }, [blocks]);

  const reviewSignature = useMemo(() => {
    if (!reviewMode && !focusedCommentId) return 'off';
    const focusPart = focusedCommentId ? `focus:${focusedCommentId}` : 'nofocus';
    const activePart = comments
      .filter((c) => (!c.resolved && reviewMode) || c.id === focusedCommentId)
      .map((c) => `${c.id}:${c.blockIds?.join(',') || c.blockId || ''}:${c.quotedText}`)
      .join('|');
    return `${focusPart}__${activePart}`;
  }, [reviewMode, comments, focusedCommentId]);

  // =========================================================================
  // SELECCIÓN PERSISTENTE — Captura continua de los bloques seleccionados
  // =========================================================================
  // Se actualiza en cada cambio de selección dentro del editor. Persiste
  // incluso cuando el foco cambia a la barra de herramientas.
  const savedSelectionRef = useRef<{
    blockIds: string[];
    isCollapsed: boolean;
    /** Serialized range info for restoring selection after format */
    rangeInfo: {
      startBlockId: string;
      startOffset: number;
      endBlockId: string;
      endOffset: number;
    } | null;
  }>({ blockIds: [], isCollapsed: true, rangeInfo: null });

  // Tipografía y dimensiones activas
  const themeStyle = THEME_STYLES[paperTheme] ?? THEME_STYLES.sepia;
  const effectiveTextColor = (customTextColor && customTextColor !== 'default')
    ? customTextColor
    : themeStyle.text;
  const fontClass = FONT_CLASSES[fontFamily] ?? FONT_CLASSES.lora;
  const fontSizeClass = fontSize === 'sm' ? 'text-sm' : fontSize === 'lg' ? 'text-lg' : 'text-base';
  const lineHeightValue = lineSpacing === '1.0' ? '22px' : lineSpacing === '2.0' ? '36px' : '28px';
  const lineHeightPx = lineSpacing === '1.0' ? 22 : lineSpacing === '2.0' ? 36 : 28;

  // Geometría y cálculo de páginas memoizado (evita bucles infinitos de re-renderizado)
  const pageSize = useMemo(() => getPageSize(layout.pageSizeId), [layout.pageSizeId]);
  const margins = layout.margins ?? DEFAULT_MARGINS;
  const marginsKey = `${margins.top}_${margins.bottom}_${margins.left}_${margins.right}_${margins.gutter ?? 0}`;
  const geo = useMemo(
    () => computeGeometry(pageSize, layout.orientation, margins),
    [pageSize, layout.orientation, marginsKey]
  );

  const contentWidthPx = Math.max(100, geo.usableWidthPx - 2);

  // Medidor DOM real (fuente única de verdad para el cálculo de alturas y saltos de página)
  const measurer = useMemo(() => {
    const configKey = `${contentWidthPx}__${fontFamily}__${fontSize}__${lineSpacing}__${paperTheme}__${entities.length}`;
    return createBlockMeasurer({
      configKey,
      widthPx: contentWidthPx,
      containerClass: `w-full ${fontClass} ${fontSizeClass}`,
      lineHeight: lineHeightValue,
      charsPerLine: estimateCharsPerLine(contentWidthPx),
      blockTag: (type) =>
        type === 'heading1' ? 'h1' : type === 'heading2' ? 'h2' : type === 'quote' ? 'blockquote' : 'p',
      blockClass: (type, align) => getBlockClass(type, paperTheme, align, fontSize, lineSpacing),
      renderInner: (text) => {
        const clean = toDisplay(text);
        if (!clean) return '<br>';
        return clean
          .split('\n')
          .map((line, lineIdx, arr) => {
            const lineHtml = detectMentions(escapeHtml(line), entities);
            return lineIdx < arr.length - 1 ? lineHtml + '<br>' : lineHtml;
          })
          .join('');
      },
    });
  }, [contentWidthPx, fontFamily, fontSize, lineSpacing, paperTheme, entities, fontClass, fontSizeClass, lineHeightValue]);

  const pagOptions = useMemo(
    () => buildPaginationOptions(geo, measurer, lineHeightPx),
    [geo, measurer, lineHeightPx]
  );
  const pages: PageLayout[] = useMemo(
    () => paginateBlocks(safeBlocks, pagOptions),
    [safeBlocks, pagOptions]
  );

  // Referencias
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const pageDomRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const lastSummaryRef = useRef<string>('');
  const lastThemeRef = useRef<PaperTheme>(paperTheme);
  const lastReviewSigRef = useRef<string>(reviewSignature);
  const forceDomRebuildRef = useRef<boolean>(true);
  const activeCaretLocRef = useRef<CaretLocation | null>(null);
  const isInternalUpdateRef = useRef<boolean>(false);
  const lastScrolledPageRef = useRef<number>(-1);
  const onSelectionStatsChangeRef = useRef(onSelectionStatsChange);
  const onSelectionCapturedRef = useRef(onSelectionCaptured);

  useEffect(() => {
    onSelectionStatsChangeRef.current = onSelectionStatsChange;
    onSelectionCapturedRef.current = onSelectionCaptured;
  }, [onSelectionStatsChange, onSelectionCaptured]);

  const captureSelectedRange = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      onSelectionStatsChangeRef.current?.({ words: 0, chars: 0, text: '' });
      setSelectionToolbar(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const startEl =
      range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement;
    const anchorEl = (
      startEl?.closest?.('[contenteditable]') ||
      ((startEl as HTMLElement | null)?.isContentEditable ? startEl : null)
    ) as HTMLElement | null;
    const text = extractRangeSelectedText(sel);
    if (!anchorEl || !text) {
      onSelectionStatsChangeRef.current?.({ words: 0, chars: 0, text: '' });
      if (!anchorEl) setSelectionToolbar(null);
      return;
    }
    const words = text.split(/\s+/).filter(Boolean).length;
    const chars = text.length;
    onSelectionStatsChangeRef.current?.({ words, chars, text });

    const blockEl = startEl?.closest?.('[data-block-id]') as HTMLElement | null;
    const blockIds = extractRangeBlockIds(sel);
    const blockId = blockIds[0] || blockEl?.getAttribute('data-block-id') || undefined;
    onSelectionCapturedRef.current?.({ text, blockId, blockIds: blockIds.length > 0 ? blockIds : undefined });
  }, []);

  // Rastreo de selección activa para contador en vivo y anclaje de comentarios
  useEffect(() => {
    document.addEventListener('selectionchange', captureSelectedRange);
    return () => document.removeEventListener('selectionchange', captureSelectedRange);
  }, [captureSelectedRange]);

  // Captura el estado de formato activo (bold, italic, tamaño, alineación, tipo de bloque)
  const captureFormatState = useCallback(() => {
    if (!onFormatStateChange) return;

    const sel = window.getSelection();
    let currentBlock: Block | undefined;
    let computedFontSize = 16;
    let isBold = false;
    let isItalic = false;
    let isUnderline = false;
    let isStrike = false;

    if (sel && sel.rangeCount > 0) {
      const anchorNode = sel.anchorNode;
      const el = (anchorNode?.nodeType === Node.ELEMENT_NODE ? anchorNode : anchorNode?.parentElement) as HTMLElement | null;

      if (el) {
        // 1. Font size
        try {
          const comp = window.getComputedStyle(el);
          const parsedSize = parseInt(comp.fontSize, 10);
          if (!isNaN(parsedSize) && parsedSize > 0) {
            computedFontSize = parsedSize;
          }
          const weight = parseInt(comp.fontWeight, 10);
          isBold = comp.fontWeight === 'bold' || (!isNaN(weight) && weight >= 600) || !!el.closest('b, strong');
          isItalic = comp.fontStyle === 'italic' || !!el.closest('i, em');
          isUnderline = comp.textDecorationLine.includes('underline') || !!el.closest('u');
          isStrike = comp.textDecorationLine.includes('line-through') || !!el.closest('s, strike');
        } catch {
          // fallback
        }

        // 2. Query command state
        try {
          if (document.queryCommandState('bold')) isBold = true;
          if (document.queryCommandState('italic')) isItalic = true;
          if (document.queryCommandState('underline')) isUnderline = true;
          if (document.queryCommandState('strikeThrough')) isStrike = true;
        } catch {
          // fallback
        }

        // 3. Block type and alignment
        const blockEl = el.closest('[data-block-id]') as HTMLElement | null;
        if (blockEl) {
          const id = blockEl.getAttribute('data-block-id');
          if (id) {
            currentBlock = safeBlocks.find((b) => b.id === id);
          }
        }
      }
    }

    if (!currentBlock && activeBlockId) {
      currentBlock = safeBlocks.find((b) => b.id === activeBlockId);
    }
    if (!currentBlock && safeBlocks.length > 0) {
      currentBlock = safeBlocks[0];
    }

    const blockType = currentBlock?.type || 'paragraph';
    const align = currentBlock?.align || 'left';

    onFormatStateChange({
      isBold,
      isItalic,
      isUnderline,
      isStrike,
      fontSizePx: computedFontSize,
      blockType,
      align,
    });
  }, [onFormatStateChange, safeBlocks, activeBlockId]);

  // Captura continua de la selección para persistirla cuando la barra roba el foco
  useEffect(() => {
    const trackSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;

      // Solo capturar si la selección está dentro de nuestro editor
      const range = sel.getRangeAt(0);
      const editorRoot = containerRef.current;
      if (!editorRoot || !editorRoot.contains(range.commonAncestorContainer)) return;

      const blockIds: string[] = [];
      const isCollapsed = sel.isCollapsed;

      if (!isCollapsed) {
        // Selección extendida: buscar todos los bloques que intersectan el rango
        const startBlock = (range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as HTMLElement)
          : range.startContainer.parentElement)?.closest?.('[data-block-id]') as HTMLElement | null;
        const endBlock = (range.endContainer.nodeType === Node.ELEMENT_NODE
          ? (range.endContainer as HTMLElement)
          : range.endContainer.parentElement)?.closest?.('[data-block-id]') as HTMLElement | null;

        if (startBlock && endBlock && startBlock === endBlock) {
          const id = startBlock.getAttribute('data-block-id');
          if (id) blockIds.push(id);
        } else {
          const rootSheet = (startBlock || endBlock)?.closest?.('[contenteditable]');
          if (rootSheet) {
            const candidates = rootSheet.querySelectorAll<HTMLElement>('[data-block-id]');
            candidates.forEach((el) => {
              if (range.intersectsNode(el)) {
                const id = el.getAttribute('data-block-id');
                if (id) blockIds.push(id);
              }
            });
          }
        }
      } else {
        // Cursor colapsado: capturar el bloque bajo el cursor
        const blockEl = (range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as HTMLElement)
          : range.startContainer.parentElement)?.closest?.('[data-block-id]') as HTMLElement | null;
        const id = blockEl?.getAttribute('data-block-id');
        if (id) blockIds.push(id);
      }

      // Guardar información del rango para restaurarlo después del formateo
      let rangeInfo: typeof savedSelectionRef.current.rangeInfo = null;
      if (blockIds.length > 0) {
        const startBlockEl = (range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as HTMLElement)
          : range.startContainer.parentElement)?.closest?.('[data-block-id]') as HTMLElement | null;
        const endBlockEl = (range.endContainer.nodeType === Node.ELEMENT_NODE
          ? (range.endContainer as HTMLElement)
          : range.endContainer.parentElement)?.closest?.('[data-block-id]') as HTMLElement | null;

        if (startBlockEl && endBlockEl) {
          // Calculate offsets within the block elements
          let startOffset = 0;
          let endOffset = 0;
          try {
            const preRangeStart = document.createRange();
            preRangeStart.selectNodeContents(startBlockEl);
            preRangeStart.setEnd(range.startContainer, range.startOffset);
            startOffset = preRangeStart.toString().length;

            const preRangeEnd = document.createRange();
            preRangeEnd.selectNodeContents(endBlockEl);
            preRangeEnd.setEnd(range.endContainer, range.endOffset);
            endOffset = preRangeEnd.toString().length;
          } catch {
            // fallback
          }

          rangeInfo = {
            startBlockId: startBlockEl.getAttribute('data-block-id') || '',
            startOffset,
            endBlockId: endBlockEl.getAttribute('data-block-id') || '',
            endOffset,
          };
        }
      }

      savedSelectionRef.current = { blockIds, isCollapsed, rangeInfo };
      captureFormatState();
    };

    document.addEventListener('selectionchange', trackSelection);
    return () => document.removeEventListener('selectionchange', trackSelection);
  }, [captureFormatState]);

  // =========================================================================
  // UNDO / REDO (Ctrl+Z / Ctrl+Y) — historial persistente por escena
  // =========================================================================
  const historyKey = sceneId || 'default';
  const initialHistory = sceneUndoHistoryCache.get(historyKey);
  const undoStackRef = useRef<Block[][]>(initialHistory ? initialHistory.undo : []);
  const redoStackRef = useRef<Block[][]>(initialHistory ? initialHistory.redo : []);
  const isUndoRedoRef = useRef<boolean>(false);
  const lastUndoCaptureRef = useRef<number>(0);

  useEffect(() => {
    const cached = sceneUndoHistoryCache.get(historyKey);
    if (cached) {
      undoStackRef.current = cached.undo;
      redoStackRef.current = cached.redo;
    } else {
      undoStackRef.current = [];
      redoStackRef.current = [];
    }
  }, [historyKey]);

  const syncHistoryCache = useCallback(() => {
    sceneUndoHistoryCache.set(historyKey, {
      undo: undoStackRef.current,
      redo: redoStackRef.current,
    });
  }, [historyKey]);

  // Registra el estado anterior al cambio (para deshacer). Se llama ANTES de
  // emitir el onChange con los nuevos bloques. Coalesa ráfagas rápidas de
  // escritura (p. ej. mantener una tecla) en un único paso de undo.
  const captureUndoState = useCallback((prevBlocks: Block[]) => {
    const now = Date.now();
    if (now - lastUndoCaptureRef.current < 900 && undoStackRef.current.length > 0) {
      return;
    }
    lastUndoCaptureRef.current = now;
    undoStackRef.current.push(prevBlocks.map((b) => ({ ...b })));
    if (undoStackRef.current.length > 60) undoStackRef.current.shift();
    redoStackRef.current = [];
    syncHistoryCache();
  }, [syncHistoryCache]);

  const performUndo = useCallback((pageIndex: number) => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    redoStackRef.current.push(safeBlocks.map((b) => ({ ...b })));
    syncHistoryCache();
    isUndoRedoRef.current = true;
    activeCaretLocRef.current = {
      pageIndex: Math.min(pageIndex, Math.max(0, prev.length - 1)),
      blockId: prev[0]?.id ?? '',
      partIndex: 0,
      childElementIndex: 0,
      offset: prev[0]?.text?.length ?? 0,
    };
    isInternalUpdateRef.current = false;
    forceDomRebuildRef.current = true;
    lastSummaryRef.current = '';
    onChange(prev);
    isUndoRedoRef.current = false;
  }, [safeBlocks, onChange, syncHistoryCache]);

  const performRedo = useCallback((pageIndex: number) => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(safeBlocks.map((b) => ({ ...b })));
    syncHistoryCache();
    isUndoRedoRef.current = true;
    activeCaretLocRef.current = {
      pageIndex: Math.min(pageIndex, Math.max(0, next.length - 1)),
      blockId: next[0]?.id ?? '',
      partIndex: 0,
      childElementIndex: 0,
      offset: next[0]?.text?.length ?? 0,
    };
    isInternalUpdateRef.current = false;
    forceDomRebuildRef.current = true;
    lastSummaryRef.current = '';
    onChange(next);
    isUndoRedoRef.current = false;
  }, [safeBlocks, onChange, syncHistoryCache]);

  // =========================================================================
  // PÁGINA ACTIVA — para el inspector contextual (panel derecho por hoja)
  // =========================================================================
  const [activePage, setActivePage] = useState<number>(() => (canvasView === 'web' ? 0 : 0));
  const lastReportedKeyRef = useRef<string>('');

  // =========================================================================
  // API IMPERATIVA — Expuesta al padre vía ref
  // =========================================================================
  // Aplica formato al DOM y restaura la selección de forma inmediata.
  const applyFormatAndRebuild = useCallback((updatedBlocks: Block[]) => {
    const selInfo = savedSelectionRef.current;
    captureUndoState(safeBlocks);
    // Forzar reconstrucción completa del DOM
    forceDomRebuildRef.current = true;
    lastSummaryRef.current = '';
    isInternalUpdateRef.current = false;
    onChange(updatedBlocks);

    // Restaurar la selección tras el re-render
    if (selInfo.rangeInfo) {
      requestAnimationFrame(() => {
        const { startBlockId, startOffset, endBlockId, endOffset } = selInfo.rangeInfo!;
        const sel = window.getSelection();
        if (!sel) return;

        let startEl: HTMLElement | null = null;
        let endEl: HTMLElement | null = null;

        for (const [, pageEl] of pageDomRefs.current) {
          if (!startEl) startEl = pageEl.querySelector(`[data-block-id="${startBlockId}"]`) as HTMLElement | null;
          if (!endEl) endEl = pageEl.querySelector(`[data-block-id="${endBlockId}"]`) as HTMLElement | null;
          if (startEl && endEl) break;
        }

        if (startEl && endEl) {
          try {
            const newRange = document.createRange();

            // Set start position
            const setPosition = (el: HTMLElement, targetOffset: number, isStart: boolean) => {
              let currentOffset = 0;
              const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
              let node: Text | null = null;
              while ((node = walker.nextNode() as Text | null)) {
                const len = node.textContent?.length || 0;
                if (currentOffset + len >= targetOffset) {
                  if (isStart) {
                    newRange.setStart(node, Math.min(targetOffset - currentOffset, len));
                  } else {
                    newRange.setEnd(node, Math.min(targetOffset - currentOffset, len));
                  }
                  return true;
                }
                currentOffset += len;
              }
              // Fallback: end of element
              if (isStart) {
                newRange.selectNodeContents(el);
                newRange.collapse(true);
              } else {
                newRange.selectNodeContents(el);
                newRange.collapse(false);
              }
              return false;
            };

            setPosition(startEl, startOffset, true);
            if (selInfo.isCollapsed) {
              newRange.collapse(true);
            } else {
              setPosition(endEl, endOffset, false);
            }

            sel.removeAllRanges();
            sel.addRange(newRange);
          } catch {
            // Best effort
          }
        }
      });
    }
  }, [safeBlocks, onChange, captureUndoState]);

  const applyInlineFontSize = useCallback((sizePx: number) => {
    try {
      const selInfo = savedSelectionRef.current;
      const sel = window.getSelection();

      // Restaurar selección si se perdió el foco
      if (selInfo.rangeInfo && (!sel || sel.rangeCount === 0 || sel.isCollapsed)) {
        const { startBlockId, startOffset, endBlockId, endOffset } = selInfo.rangeInfo;
        let startEl: HTMLElement | null = null;
        let endEl: HTMLElement | null = null;
        for (const [, pageEl] of pageDomRefs.current) {
          if (!startEl) startEl = pageEl.querySelector(`[data-block-id="${startBlockId}"]`);
          if (!endEl) endEl = pageEl.querySelector(`[data-block-id="${endBlockId}"]`);
          if (startEl && endEl) break;
        }
        if (startEl && endEl && sel) {
          const newRange = document.createRange();
          const setPos = (el: HTMLElement, targetOffset: number, isStart: boolean) => {
            let currentOffset = 0;
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            let node: Text | null = null;
            while ((node = walker.nextNode() as Text | null)) {
              const len = node.textContent?.length || 0;
              if (currentOffset + len >= targetOffset) {
                if (isStart) newRange.setStart(node, Math.min(targetOffset - currentOffset, len));
                else newRange.setEnd(node, Math.min(targetOffset - currentOffset, len));
                return true;
              }
              currentOffset += len;
            }
            if (isStart) { newRange.selectNodeContents(el); newRange.collapse(true); }
            else { newRange.selectNodeContents(el); newRange.collapse(false); }
            return false;
          };
          setPos(startEl, startOffset, true);
          setPos(endEl, endOffset, false);
          sel.removeAllRanges();
          sel.addRange(newRange);
        }
      }

      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand('fontSize', false, '7');

      for (const [, pageEl] of pageDomRefs.current) {
        const elements = pageEl.querySelectorAll('font[size="7"], [style*="-webkit-xxx-large"], [style*="font-size: 7"], [style*="xxx-large"]');
        elements.forEach((el) => {
          (el as HTMLElement).removeAttribute('size');
          (el as HTMLElement).style.fontSize = `${sizePx}px`;
        });
      }

      // Notificar cambio de input para sincronizar
      const pageEl = pageDomRefs.current.get(activePage);
      if (pageEl) {
        pageEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } catch (err) {
      console.error('Error applying font size:', err);
    }
  }, [activePage]);

  const getCurrentSelectionFontSize = useCallback((): number => {
    try {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const node = sel.anchorNode;
        const el = (node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement) as HTMLElement | null;
        if (el) {
          const computed = window.getComputedStyle(el).fontSize;
          const parsed = parseInt(computed, 10);
          if (!isNaN(parsed) && parsed > 0) return parsed;
        }
      }
    } catch {}
    return 16;
  }, []);

  const increaseFontSize = useCallback(() => {
    const current = getCurrentSelectionFontSize();
    const next = FONT_SIZE_STEPS.find((s) => s > current) || FONT_SIZE_STEPS[FONT_SIZE_STEPS.length - 1];
    applyInlineFontSize(next);
  }, [getCurrentSelectionFontSize, applyInlineFontSize]);

  const decreaseFontSize = useCallback(() => {
    const current = getCurrentSelectionFontSize();
    const prev = [...FONT_SIZE_STEPS].reverse().find((s) => s < current) || FONT_SIZE_STEPS[0];
    applyInlineFontSize(prev);
  }, [getCurrentSelectionFontSize, applyInlineFontSize]);

  // Calcula los ids de entidades mencionadas en una página (a partir de sus bloques).
  const mentionedEntityIdsForPage = useCallback(
    (pageIndex: number): string[] => {
      const page = pages[pageIndex];
      if (!page) return [];
      const found: string[] = [];
      for (const pb of page.blocks) {
        const ids = extractMentionedEntityIds(pb.text, entities);
        for (const id of ids) {
          if (!found.includes(id)) found.push(id);
        }
      }
      return found;
    },
    [pages, entities]
  );

  const reportActivePage = useCallback(
    (pageIndex: number) => {
      const clampedPage = Math.min(Math.max(0, pageIndex), Math.max(0, pages.length - 1));
      const currentIds = mentionedEntityIdsForPage(clampedPage);
      const reportKey = `${clampedPage}:${currentIds.slice().sort().join(',')}`;

      if (reportKey === lastReportedKeyRef.current) {
        return;
      }
      lastReportedKeyRef.current = reportKey;
      setActivePage(clampedPage);

      if (onActivePageChange) {
        const page = pages[clampedPage];
        const firstVisible = page?.blocks.find(
          (b) => b.block.type !== 'pageBreak' && b.block.type !== 'columnBreak'
        );
        onActivePageChange({
          pageIndex: clampedPage,
          mentionedEntityIds: currentIds,
          anchorBlockId: firstVisible?.block.id ?? null,
        });
      }
    },
    [onActivePageChange, mentionedEntityIdsForPage, pages]
  );

  useImperativeHandle(ref, () => ({
    applyBlockFormat: (type: BlockType) => {
      const ids = savedSelectionRef.current.blockIds.length > 0
        ? savedSelectionRef.current.blockIds
        : (activeBlockId ? [activeBlockId] : [safeBlocks[0].id]);
      if (ids.length === 0) return;
      const updated = applyBlockFormat(safeBlocks, ids, type);
      applyFormatAndRebuild(updated);
    },
    applyAlignment: (align: BlockAlign) => {
      const ids = savedSelectionRef.current.blockIds.length > 0
        ? savedSelectionRef.current.blockIds
        : (activeBlockId ? [activeBlockId] : [safeBlocks[0].id]);
      if (ids.length === 0) return;
      const updated = applyBlockAlignment(safeBlocks, ids, align);
      applyFormatAndRebuild(updated);
    },
    applyInlineFontSize,
    increaseFontSize,
    decreaseFontSize,
    getSelectedBlockIds: () => savedSelectionRef.current.blockIds,
    hasActiveSelection: () => !savedSelectionRef.current.isCollapsed && savedSelectionRef.current.blockIds.length > 0,
    performUndo: () => performUndo(activePage),
    performRedo: () => performRedo(activePage),
    scrollToPage: (pageIndex: number) => {
      const clamped = Math.min(Math.max(0, pageIndex), Math.max(0, pages.length - 1));
      reportActivePage(clamped);
      scrollCaretIntoView(clamped, null, 'start', 'smooth', false);
      // Focus first block of target page
      const pageEl = pageDomRefs.current.get(clamped);
      if (pageEl) pageEl.focus();
    },
    focusStart: () => {
      reportActivePage(0);
      scrollCaretIntoView(0, null, 'start', 'smooth', false);
      const firstPageEl = pageDomRefs.current.get(0);
      if (firstPageEl) {
        firstPageEl.focus();
        const firstBlockEl = firstPageEl.querySelector('[data-block-id]') as HTMLElement | null;
        if (firstBlockEl) {
          setCaretPositionInElement(firstBlockEl, 0);
        }
      }
    },
    insertSnippet: (text: string) => {
      const selInfo = savedSelectionRef.current;
      const targetBlockId = selInfo.blockIds.length > 0 ? selInfo.blockIds[0] : (activeBlockId || safeBlocks[0]?.id);
      if (!targetBlockId) return;

      const blockIdx = safeBlocks.findIndex((b) => b.id === targetBlockId);
      if (blockIdx === -1) return;

      const targetBlock = safeBlocks[blockIdx];
      let newText = targetBlock.text;

      if (selInfo.rangeInfo && selInfo.rangeInfo.startBlockId === targetBlockId && selInfo.rangeInfo.endBlockId === targetBlockId) {
        const { startOffset, endOffset } = selInfo.rangeInfo;
        const minOff = Math.min(startOffset, endOffset);
        const maxOff = Math.max(startOffset, endOffset);
        if (minOff !== maxOff) {
          if (text === '«»' || text === '« »') {
            const selectedText = targetBlock.text.slice(minOff, maxOff);
            newText = targetBlock.text.slice(0, minOff) + '«' + selectedText + '»' + targetBlock.text.slice(maxOff);
          } else {
            newText = targetBlock.text.slice(0, minOff) + text + targetBlock.text.slice(maxOff);
          }
        } else {
          newText = targetBlock.text.slice(0, minOff) + text + targetBlock.text.slice(minOff);
        }
      } else {
        newText = targetBlock.text + text;
      }

      const updated = [...safeBlocks];
      updated[blockIdx] = { ...targetBlock, text: newText };
      applyFormatAndRebuild(updated);
    },
    insertSceneBreak: () => {
      const targetBlockId = activeBlockId || safeBlocks[safeBlocks.length - 1]?.id;
      const breakBlock = makeBlock('paragraph', '*  *  *');
      breakBlock.align = 'center';
      const newPara = makeBlock('paragraph', '');

      let updated: Block[];
      if (targetBlockId) {
        updated = insertBlockAfter(safeBlocks, targetBlockId, breakBlock);
        updated = insertBlockAfter(updated, breakBlock.id, newPara);
      } else {
        updated = [...safeBlocks, breakBlock, newPara];
      }

      applyFormatAndRebuild(updated);
      if (onActiveBlockChange) {
        onActiveBlockChange(newPara.id);
      }
    },
  }), [safeBlocks, activeBlockId, applyFormatAndRebuild, applyInlineFontSize, increaseFontSize, decreaseFontSize, performUndo, performRedo, activePage, pages.length, reportActivePage, onActiveBlockChange]);

  const scrollToPageIfNeeded = (pageIdx: number, targetEl?: HTMLElement | null, force = false) => {
    if (pageIdx < 0) return;
    const prevPage = lastScrolledPageRef.current;
    if (force || pageIdx !== prevPage) {
      const align: 'start' | 'cursor' = (pageIdx < prevPage && prevPage !== -1) || force ? 'cursor' : 'start';
      lastScrolledPageRef.current = pageIdx;
      scrollCaretIntoView(pageIdx, targetEl, align, 'smooth', isTypewriterMode);
    }
  };

  // Sincronizar en tiempo real cuando el texto, bloques o entidades cambian en la hoja activa
  useEffect(() => {
    reportActivePage(activePage);
  }, [pages, entities, activePage, reportActivePage]);

  // Firma guardada para prevenir notificaciones idénticas que causen re-renders infinitos
  const lastReportedPagesSignatureRef = useRef<string>('');

  // Notificar al padre cuando las páginas paginadas cambian (para panel de miniaturas)
  useEffect(() => {
    if (!onPagesChange) return;
    const sig = `${pages.length}:${pages.map((p) => `${p.pageNumber}_${p.blocks.length}_${p.blocks.map((b) => `${b.block.id}:${b.partIndex}:${b.text.length}`).join(',')}`).join('|')}`;
    if (sig !== lastReportedPagesSignatureRef.current) {
      lastReportedPagesSignatureRef.current = sig;
      onPagesChange(pages);
    }
  }, [pages, onPagesChange]);

  // Detección de la hoja visible durante el scroll para actualizar ENTITIES IN PAGE automáticamente
  useEffect(() => {
    if (canvasView === 'web') return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry && bestEntry.target) {
          const match = bestEntry.target.id.match(/^sheet-wrapper-(\d+)$/);
          if (match) {
            const idx = parseInt(match[1], 10);
            if (!isNaN(idx)) {
              reportActivePage(idx);
            }
          }
        }
      },
      {
        root: null,
        threshold: [0.2, 0.5, 0.8],
      }
    );

    pages.forEach((_, idx) => {
      const el = document.getElementById(`sheet-wrapper-${idx}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [pages.length, canvasView, reportActivePage]);

  // =========================================================================
  // MENCIÓN OVERLAY — popover de la card y menú @ de autocompletado
  // =========================================================================
  const [mentionPopover, setMentionPopover] = useState<{ entity: Entity; x: number; y: number } | null>(null);
  const popoverTimerRef = useRef<number | null>(null);
  // Bloquea re-abrir el popover para la misma mención al hacer clic/hover repetido.
  const mentionLockedRef = useRef<string | null>(null);

  // Popover de comentario al pasar el mouse y píldora flotante al subrayar en Modo Editor
  const [commentPopover, setCommentPopover] = useState<{ comment: SceneComment; x: number; y: number } | null>(null);
  const commentPopoverTimerRef = useRef<number | null>(null);
  const commentLockedRef = useRef<string | null>(null);
  const [selectionToolbar, setSelectionToolbar] = useState<{
    text: string;
    blockId?: string;
    blockIds?: string[];
    x: number;
    y: number;
  } | null>(null);

  // Estado del menú "@" (autocompletado)
  const [mentionMenu, setMentionMenu] = useState<{
    x: number;
    y: number;
    pageIndex: number;
    blockId: string;
    query: string;
  } | null>(null);
  const [mentionQuery, setMentionQuery] = useState<string>('');
  const [mentionActiveIndex, setMentionActiveIndex] = useState<number>(0);

  // --- Popover de la card ---
  const openPopoverForSpan = useCallback((span: HTMLElement, entity: Entity) => {
    const rect = span.getBoundingClientRect();
    mentionLockedRef.current = entity.id;
    setMentionPopover({
      entity,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  }, []);

  const schedulePopover = useCallback(
    (span: HTMLElement, entity: Entity, delay = 260) => {
      if (popoverTimerRef.current) window.clearTimeout(popoverTimerRef.current);
      popoverTimerRef.current = window.setTimeout(() => {
        if (mentionLockedRef.current === entity.id) return;
        openPopoverForSpan(span, entity);
      }, delay);
    },
    [openPopoverForSpan]
  );

  const cancelPopover = useCallback(() => {
    if (popoverTimerRef.current) {
      window.clearTimeout(popoverTimerRef.current);
      popoverTimerRef.current = null;
    }
  }, []);

  const closePopover = useCallback(() => {
    cancelPopover();
    setMentionPopover(null);
    mentionLockedRef.current = null;
  }, [cancelPopover]);

  const scheduleCommentPopover = useCallback(
    (mark: HTMLElement, comment: SceneComment, delay = 180) => {
      if (commentPopoverTimerRef.current) window.clearTimeout(commentPopoverTimerRef.current);
      commentPopoverTimerRef.current = window.setTimeout(() => {
        if (commentLockedRef.current === comment.id) return;
        const rect = mark.getBoundingClientRect();
        commentLockedRef.current = comment.id;
        setCommentPopover({
          comment,
          x: Math.min(window.innerWidth - 150, Math.max(150, rect.left + rect.width / 2)),
          y: Math.max(72, rect.top - 8),
        });
      }, delay);
    },
    []
  );

  const cancelCommentPopover = useCallback(() => {
    if (commentPopoverTimerRef.current) {
      window.clearTimeout(commentPopoverTimerRef.current);
      commentPopoverTimerRef.current = null;
    }
  }, []);

  const closeCommentPopover = useCallback(() => {
    cancelCommentPopover();
    setCommentPopover(null);
    commentLockedRef.current = null;
  }, [cancelCommentPopover]);

  const updateSelectionFloatingPill = useCallback(() => {
    if (!reviewMode) {
      setSelectionToolbar(null);
      return;
    }
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSelectionToolbar(null);
      return;
    }
    const text = extractRangeSelectedText(sel);
    if (!text) {
      setSelectionToolbar(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const startEl =
      range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement;
    const sheetEl = (
      startEl?.closest?.('[contenteditable]') ||
      ((startEl as HTMLElement | null)?.isContentEditable ? startEl : null)
    ) as HTMLElement | null;
    if (!sheetEl) {
      setSelectionToolbar(null);
      return;
    }
    const blockEl = startEl?.closest?.('[data-block-id]') as HTMLElement | null;
    const blockIds = extractRangeBlockIds(sel);
    const blockId = blockIds[0] || blockEl?.getAttribute('data-block-id') || undefined;
    const rawRect = range.getBoundingClientRect();
    const rect = rawRect.width > 0 || rawRect.height > 0 ? rawRect : range.getClientRects()[0];
    if (!rect) {
      setSelectionToolbar(null);
      return;
    }
    setSelectionToolbar({
      text,
      blockId,
      blockIds: blockIds.length > 0 ? blockIds : undefined,
      x: Math.min(window.innerWidth - 80, Math.max(80, rect.left + rect.width / 2)),
      y: Math.max(58, rect.top - 10),
    });
  }, [reviewMode]);

  useEffect(() => {
    if (!reviewMode) {
      setSelectionToolbar(null);
      closeCommentPopover();
    }
  }, [reviewMode, closeCommentPopover]);

  // Cierra el popover y el menú al hacer scroll, resize o clic fuera en cualquier parte de la app
  useEffect(() => {
    const handler = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest?.('[role="listbox"]') ||
        target?.closest?.('.mention-popover-host') ||
        target?.closest?.('.comment-popover-host') ||
        target?.closest?.('.comment-selection-pill') ||
        target?.closest?.('[data-mention-menu]') ||
        target?.closest?.('.mention-menu-container')
      ) {
        return;
      }
      setMentionPopover(null);
      setCommentPopover(null);
      commentLockedRef.current = null;
      setSelectionToolbar(null);
      setMentionMenu(null);
      setMentionQuery('');
    };

    window.addEventListener('scroll', handler, true);
    window.addEventListener('resize', handler);
    window.addEventListener('pointerdown', handler, true);
    return () => {
      window.removeEventListener('scroll', handler, true);
      window.removeEventListener('resize', handler);
      window.removeEventListener('pointerdown', handler, true);
    };
  }, []);

  // Cierra automáticamente los menús de mención al cambiar de página
  useEffect(() => {
    setMentionPopover(null);
    setMentionMenu(null);
    setMentionQuery('');
  }, [activePage]);

  // --- Menú @ (autocompletado) ---
  // Intérprete de íconos por tipo de codex (para el menú).
  const typeIcon = (type: EntityType): React.ReactNode => MENTION_TYPE_ICONS[type];

  // Lista agrupada y filtrada para el menú.
  const mentionGroups = React.useMemo(() => {
    if (!mentionMenu) return [];
    const map = groupEntitiesByType(entities);
    const q = mentionQuery.trim().toLowerCase();
    return ENTITY_TYPE_ORDER.map((type) => {
      const list = map.get(type) ?? [];
      const filtered = q ? list.filter((e) => e.name.toLowerCase().includes(q)) : list;
      return { type, label: ENTITY_TYPE_LABELS[type], entities: filtered, icon: typeIcon(type) };
    }).filter((g) => g.entities.length > 0);
  }, [entities, mentionMenu, mentionQuery]);

  const totalMentionItems = React.useMemo(
    () => mentionGroups.reduce((acc, g) => acc + g.entities.length, 0),
    [mentionGroups]
  );

  // Reset del índice activo al cambiar la query.
  useEffect(() => {
    setMentionActiveIndex(0);
  }, [mentionQuery]);

  // Ajusta el índice activo cuando cambia la lista (p. ej. flechas arriba/abajo).
  const clampMentionIndex = useCallback(
    (i: number) => {
      if (totalMentionItems <= 0) return 0;
      if (i < 0) return totalMentionItems - 1;
      if (i >= totalMentionItems) return 0;
      return i;
    },
    [totalMentionItems]
  );

  // Resuelve la entidad en el índice activo (recorriendo grupos).
  const entityAtMentionIndex = useCallback(
    (i: number): Entity | null => {
      let idx = i;
      for (const g of mentionGroups) {
        if (idx < g.entities.length) return g.entities[idx];
        idx -= g.entities.length;
      }
      return null;
    },
    [mentionGroups]
  );

  // --- Apertura/cierre del menú @ ---
  const openMentionMenuAt = useCallback((pageIndex: number, blockId: string, x: number, y: number, query: string) => {
    setMentionQuery(query);
    setMentionActiveIndex(0);
    setMentionMenu({ x, y, pageIndex, blockId, query });
  }, []);

  const closeMentionMenu = useCallback(() => {
    setMentionMenu(null);
    setMentionQuery('');
    setMentionActiveIndex(0);
  }, []);

  // Inserta "@Nombre" en el bloque indicado y cierra el menú.
  const insertMentionAt = useCallback(
    (blockId: string, query: string, entity: Entity) => {
      const blockIndex = safeBlocks.findIndex((b) => b.id === blockId);
      if (blockIndex === -1) {
        closeMentionMenu();
        return;
      }
      const block = safeBlocks[blockIndex];
      // Localiza el inicio de la mención "@..." en el texto
      const atStart = block.text.lastIndexOf('@');
      const prefix = atStart >= 0 ? block.text.slice(0, atStart) : block.text;
      let suffix = '';
      if (atStart >= 0) {
        const rest = block.text.slice(atStart);
        let rawSuffix = rest;
        if (query && rest.toLowerCase().startsWith('@' + query.toLowerCase())) {
          rawSuffix = rest.slice(1 + query.length);
        } else {
          const m = rest.match(/^@[^\s]*/);
          rawSuffix = m ? rest.slice(m[0].length) : rest.slice(1);
        }
        suffix = rawSuffix.startsWith(' ') ? rawSuffix.slice(1) : rawSuffix;
      }

      const updated = [...safeBlocks];
      updated[blockIndex] = { ...block, text: prefix + '@' + entity.name + ' ' + suffix };
      const pageIdx = mentionMenu?.pageIndex ?? 0;
      const newOffset = prefix.length + 1 + entity.name.length + 1; // Colocar cursor tras "@Nombre "
      activeCaretLocRef.current = {
        pageIndex: pageIdx,
        blockId,
        partIndex: 0,
        childElementIndex: blockIndex,
        offset: newOffset,
      };
      isInternalUpdateRef.current = false;
      forceDomRebuildRef.current = true;
      lastSummaryRef.current = '';
      closeMentionMenu();
      captureUndoState(safeBlocks);
      onChange(updated);

      // Restaurar el foco y el cursor inmediatamente para continuar escribiendo sin necesidad de clic
      requestAnimationFrame(() => {
        const pageEl = pageDomRefs.current.get(pageIdx);
        if (pageEl && activeCaretLocRef.current) {
          restoreCaretLocation(pageDomRefs.current, activeCaretLocRef.current);
        }
      });
    },
    [safeBlocks, mentionMenu, closeMentionMenu, onChange, captureUndoState]
  );

  const selectMentionEntity = useCallback(
    (entity: Entity) => {
      if (!mentionMenu) return;
      insertMentionAt(mentionMenu.blockId, mentionMenu.query, entity);
    },
    [mentionMenu, insertMentionAt]
  );

  // Escalado responsivo adaptativo (para página simple o doble página enfrentada)
  useEffect(() => {
    const measure = () => {
      const el = containerRef.current;
      if (!el) return;
      const parent = el.parentElement;
      const available = parent ? parent.getBoundingClientRect().width - 32 : el.getBoundingClientRect().width;
      const targetWidth = canvasSpread === 'double' ? (geo.widthPx * 2 + 32) : geo.widthPx;
      if (available > 0 && available < targetWidth) {
        setScale(Math.max(0.35, available / targetWidth));
      } else {
        setScale(1);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [geo.widthPx, canvasSpread]);

  // Sincronización del DOM cuando la distribución de páginas, el formato, tema, estilos o comentarios activos cambian
  useEffect(() => {
    const newSummary = `${getPagesSummary(pages, paperTheme, fontFamily, fontSize, lineSpacing)}__${reviewSignature}`;
    const themeChanged = lastThemeRef.current !== paperTheme;
    const reviewSigChanged = lastReviewSigRef.current !== reviewSignature;

    // Actualizar el DOM si la estructura, formato, tema, fuente, interlineado o comentarios visibles cambiaron
    if (newSummary !== lastSummaryRef.current || forceDomRebuildRef.current || themeChanged) {
      pages.forEach((page, pageIdx) => {
        const domEl = pageDomRefs.current.get(pageIdx);
        if (!domEl) return;
        domEl.innerHTML = renderBlocksHtml(
          page.blocks,
          entities,
          paperTheme,
          fontSize,
          lineSpacing,
          safeBlocks,
          comments,
          reviewMode,
          focusedCommentId
        );
      });

      if (activeCaretLocRef.current && !reviewSigChanged) {
        const loc = activeCaretLocRef.current;
        const focusedEl = restoreCaretLocation(pageDomRefs.current, loc);
        if (!themeChanged) {
          scrollToPageIfNeeded(loc.pageIndex, focusedEl, true);
        }
      }

      lastSummaryRef.current = newSummary;
      lastThemeRef.current = paperTheme;
      lastReviewSigRef.current = reviewSignature;
      forceDomRebuildRef.current = false;
    }

    isInternalUpdateRef.current = false;
  }, [pages, entities, paperTheme, fontFamily, fontSize, lineSpacing, comments, reviewMode, reviewSignature, safeBlocks, focusedCommentId]);

  // Al hacer clic en un comentario del panel, desplazarse suavemente hacia la palabra resaltada
  useEffect(() => {
    if (!focusedCommentId) return;
    const timer = window.setTimeout(() => {
      const markEl = document.querySelector<HTMLElement>(
        `.comment-highlight[data-comment-id="${focusedCommentId}"]`
      );
      if (markEl) {
        markEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const targetComment = comments.find((c) => c.id === focusedCommentId);
      if (targetComment?.blockId) {
        const blockEl = document.querySelector<HTMLElement>(`[data-block-id="${targetComment.blockId}"]`);
        blockEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [focusedCommentId, comments]);

  // Captura la posición actual del caret en una página SIN reconstruir el DOM.
  const captureActiveCaret = (pageIndex: number) => {
    const pageEl = pageDomRefs.current.get(pageIndex);
    if (!pageEl) return;
    const loc = getCaretLocation(pageEl, pageIndex);
    if (loc) {
      activeCaretLocRef.current = loc;
      if (loc.blockId && onActiveBlockChange) {
        onActiveBlockChange(loc.blockId);
      }
    }
    reportActivePage(pageIndex);
    if (isTypewriterMode && loc) {
      const targetEl = pageEl.querySelector(`[data-block-id="${loc.blockId}"]`) as HTMLElement | null;
      scrollCaretIntoView(pageIndex, targetEl, 'cursor', 'smooth', true);
    }
  };

  // Manejador del input de texto
  // Detecta si el usuario está escribiendo una mención "@" y mantiene el menú.
  const captureMentionFromDom = (pageEl: HTMLElement, pageIndex: number, caretLoc: CaretLocation | null) => {
    if (!caretLoc) {
      closeMentionMenu();
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      closeMentionMenu();
      return;
    }

    const range = sel.getRangeAt(0);
    const container = range.startContainer;
    const offset = range.startOffset;

    // Si el cursor está dentro de una mención ya insertada (.mention), cerrar menú
    if (container.parentElement?.closest('.mention')) {
      closeMentionMenu();
      return;
    }

    // Extraer únicamente el texto del nodo actual antes del cursor para no capturar menciones anteriores del bloque
    let textBeforeCaret = '';
    if (container.nodeType === Node.TEXT_NODE) {
      textBeforeCaret = (container.textContent || '').slice(0, offset);
    } else if (container.nodeType === Node.ELEMENT_NODE) {
      const blockEl = (container as HTMLElement).closest('[data-block-id]') as HTMLElement | null;
      if (blockEl) {
        textBeforeCaret = (blockEl.innerText || '').slice(0, offset);
      }
    }

    const query = extractMentionQuery(textBeforeCaret, textBeforeCaret.length, entities);
    if (query === null) {
      closeMentionMenu();
      return;
    }

    // Posicionar el menú cerca del cursor
    const rect = (() => {
      try {
        const clientRects = range.getClientRects();
        if (clientRects.length > 0) {
          const r = clientRects[0];
          return { left: r.left, top: r.bottom };
        }
        const bRect = range.getBoundingClientRect();
        if (bRect && (bRect.left > 0 || bRect.top > 0)) {
          return { left: bRect.left, top: bRect.bottom };
        }
      } catch {
        /* ignore */
      }
      const blockEl = pageEl.querySelector(`[data-block-id="${caretLoc.blockId}"]`) as HTMLElement | null;
      if (blockEl) {
        const r = blockEl.getBoundingClientRect();
        return { left: r.left, top: r.bottom };
      }
      return { left: 100, top: 100 };
    })();

    if (!mentionMenu) {
      openMentionMenuAt(pageIndex, caretLoc.blockId, rect.left, rect.top, query);
    } else {
      setMentionQuery(query);
      setMentionMenu((m) =>
        m ? { ...m, query, pageIndex, blockId: caretLoc.blockId, y: rect.top, x: rect.left } : m
      );
    }
  };

  const handlePageInput = useCallback(
    (pageIndex: number, target: HTMLDivElement) => {
      // Guardar posición actual del cursor antes de cualquier cambio
      const caretLoc = getCaretLocation(target, pageIndex);
      activeCaretLocRef.current = caretLoc;
      captureMentionFromDom(target, pageIndex, caretLoc);

      // 1. Extraer entradas de todas las páginas
      const allPageEntries: RawDomEntry[][] = [];
      pages.forEach((p, idx) => {
        if (idx === pageIndex) {
          allPageEntries.push(extractPageEntriesFromDom(target));
        } else {
          const dom = pageDomRefs.current.get(idx);
          if (dom) {
            allPageEntries.push(extractPageEntriesFromDom(dom));
          } else {
            allPageEntries.push(
              p.blocks.map((pb) => ({
                id: pb.block.id,
                type: pb.block.type,
                text: pb.text,
                partIndex: pb.partIndex,
              }))
            );
          }
        }
      });

      // 2. Combinar bloques y calcular si la paginación cambia
      const combinedBlocks = combineAllPagesIntoBlocks(allPageEntries);
      const newPages = paginateBlocks(combinedBlocks, pagOptions);
      const newSummary = getPagesSummary(newPages, paperTheme, fontFamily, fontSize, lineSpacing);

      // 3. Marcar si es actualización interna dentro de la misma página (sin reflow de páginas)
      if (newSummary === lastSummaryRef.current && newPages.length === pages.length) {
        isInternalUpdateRef.current = true;
      } else {
        isInternalUpdateRef.current = false;
        forceDomRebuildRef.current = true;
        lastSummaryRef.current = '';
      }

      // 3.5 Registrar el estado previo para Ctrl+Z (salvo que sea un undo/redo).
      if (!isUndoRedoRef.current) {
        captureUndoState(safeBlocks);
      }

      // 4. Notificar cambio a React
      onChange(combinedBlocks);
    },
    [pages, pagOptions, onChange]
  );

  // ---------------------------------------------------------------------------
  // CRUCE DE PÁGINAS CON BACKSPACE / DELETE (comportamiento estilo MS Word)
  // ---------------------------------------------------------------------------
  // Devuelve el último bloque "real" (distinto de pageBreak/columnBreak) de la
  // página anterior a la dada, recorriendo páginas vacías de salto atrás. Si no
  // existe ninguno devuelve (página, bloque) con null.
  function findPrevContent(currentPageIndex: number): { pageIndex: number; pb: PageBlock | null } {
    for (let p = currentPageIndex - 1; p >= 0; p--) {
      const blocks = pages[p]?.blocks ?? [];
      for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i];
        if (b.block.type !== 'pageBreak' && b.block.type !== 'columnBreak') {
          return { pageIndex: p, pb: b };
        }
      }
    }
    return { pageIndex: -1, pb: null };
  }

  // Devuelve el primer bloque "real" de la página siguiente, recorriendo páginas
  // de salto adelante. Si no existe ninguno devuelve (página, bloque) con null.
  function findNextContent(currentPageIndex: number): { pageIndex: number; pb: PageBlock | null } {
    for (let p = currentPageIndex + 1; p < pages.length; p++) {
      const blocks = pages[p]?.blocks ?? [];
      for (const b of blocks) {
        if (b.block.type !== 'pageBreak' && b.block.type !== 'columnBreak') {
          return { pageIndex: p, pb: b };
        }
      }
    }
    return { pageIndex: -1, pb: null };
  }

  // Lanza un re-render de estructura (summary distinto) para que React aplique los
  // bloques y el useEffect restaure el caret en `activeCaretLocRef`.
  const commitStructuralChange = (updatedBlocks: Block[], caret: CaretLocation) => {
    activeCaretLocRef.current = caret;
    isInternalUpdateRef.current = false;
    forceDomRebuildRef.current = true;
    lastSummaryRef.current = '';
    // Solo registrar undo si realmente cambió el contenido (no en el caso de
    // "mover cursor" donde updatedBlocks es el mismo array que safeBlocks).
    if (updatedBlocks !== safeBlocks && !isUndoRedoRef.current) {
      captureUndoState(safeBlocks);
    }
    onChange(updatedBlocks);
  };

  // Elimina los saltos de página/columna que quedan huérfanos AL FINAL del
  // documento. Un salto sin contenido después no separa nada real y provoca
  // páginas en blanco fantasma (p. ej. una "página 2 vacía"). Esto imita a Word,
  // donde un salto de página al final no deja una hoja en blanco eterna.
  const trimTrailingBreaks = (blocks: Block[]): Block[] => {
    let i = blocks.length - 1;
    while (i >= 0) {
      const b = blocks[i];
      if (b.type !== 'pageBreak' && b.type !== 'columnBreak') break;
      i -= 1;
    }
    if (i === blocks.length - 1) return blocks;
    const result = blocks.slice(0, i + 1);
    return result.length > 0 ? result : [makeBlock('paragraph', '')];
  };

  // Coloca el caret (sin reconstruir el DOM) al final de un PageBlock concreto.
  const placeCaretAtEndOfPageBlock = (loc: { pageIndex: number; blockId: string; partIndex?: number }) => {
    const pageEl = pageDomRefs.current.get(loc.pageIndex);
    if (!pageEl) return;
    const selector =
      loc.partIndex !== undefined
        ? `[data-block-id="${loc.blockId}"][data-part-index="${loc.partIndex}"]`
        : `[data-block-id="${loc.blockId}"]`;
    const el = (pageEl.querySelector(selector) ||
      pageEl.querySelector(`[data-block-id="${loc.blockId}"]`)) as HTMLElement | null;
    if (!el) return;
    pageEl.focus({ preventScroll: true });
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
    // Sincronizar el caret guardado (para restores posteriores)
    const caretLoc = getCaretLocation(pageEl, loc.pageIndex);
    if (caretLoc) activeCaretLocRef.current = caretLoc;
    reportActivePage(loc.pageIndex);
    scrollToPageIfNeeded(loc.pageIndex, el, true);
  };

  // Coloca el caret (sin reconstruir el DOM) al inicio de un PageBlock concreto.
  const placeCaretAtStartOfPageBlock = (loc: { pageIndex: number; blockId: string; partIndex?: number }) => {
    const pageEl = pageDomRefs.current.get(loc.pageIndex);
    if (!pageEl) return;
    const selector =
      loc.partIndex !== undefined
        ? `[data-block-id="${loc.blockId}"][data-part-index="${loc.partIndex}"]`
        : `[data-block-id="${loc.blockId}"]`;
    const el = (pageEl.querySelector(selector) ||
      pageEl.querySelector(`[data-block-id="${loc.blockId}"]`)) as HTMLElement | null;
    if (!el) return;
    pageEl.focus({ preventScroll: true });
    setCaretPositionInElement(el, 0);
    const caretLoc = getCaretLocation(pageEl, loc.pageIndex);
    if (caretLoc) activeCaretLocRef.current = caretLoc;
    reportActivePage(loc.pageIndex);
    scrollToPageIfNeeded(loc.pageIndex, el, true);
  };

  // Manejo de eventos de teclado (Ctrl+Enter, Enter, Backspace, Delete, flechas)
  const handlePageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, pageIndex: number) => {
    // ---- Menú "@" activo: gestionar navegación por teclado ----
    if (mentionMenu) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        setMentionActiveIndex((i) => clampMentionIndex(i + 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        setMentionActiveIndex((i) => clampMentionIndex(i - 1));
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        const entity = entityAtMentionIndex(mentionActiveIndex);
        if (entity) {
          selectMentionEntity(entity);
        } else {
          closeMentionMenu();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeMentionMenu();
        return;
      }
      // Backspace/al borrar el "@" se detectará en onInput (captureMentionFromDom).
    }

    // ---- Undo / Redo (Ctrl/Cmd + Z / Y) ----
    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      closeMentionMenu();
      performUndo(pageIndex);
      return;
    }
    if (e.key === 'y' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      closeMentionMenu();
      performRedo(pageIndex);
      return;
    }
    if (e.key.toLowerCase() === 'z' && e.shiftKey && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      closeMentionMenu();
      performRedo(pageIndex);
      return;
    }

    // ---- Backspace en el inicio de página o en elemento de lista vacío ----
    if (e.key === 'Backspace') {
      // Si hay una selección no-colapsada (p. ej. varios párrafos/líneas), NO
      // interceptar: dejar que el navegador borre la selección de golpe.
      const sel0 = window.getSelection();
      if (sel0 && !sel0.isCollapsed && sel0.toString().length > 0) {
        return;
      }
      const pageEl = pageDomRefs.current.get(pageIndex);
      if (!pageEl) return;
      const caret = getCaretLocation(pageEl, pageIndex);
      if (!caret) return;

      // Si estamos al inicio (offset 0) de un elemento de lista vacío, Backspace cancela la lista y vuelve a párrafo normal
      if (caret.offset === 0) {
        const curBlockIdx = safeBlocks.findIndex((b) => b.id === caret.blockId);
        if (curBlockIdx >= 0) {
          const curBlock = safeBlocks[curBlockIdx];
          if (
            (curBlock.type === 'bulletList' || curBlock.type === 'numberedList') &&
            curBlock.text === ''
          ) {
            e.preventDefault();
            const updated = [...safeBlocks];
            updated[curBlockIdx] = { ...curBlock, type: 'paragraph' };
            activeCaretLocRef.current = {
              pageIndex,
              blockId: curBlock.id,
              partIndex: 0,
              childElementIndex: curBlockIdx,
              offset: 0,
            };
            isInternalUpdateRef.current = false;
            captureUndoState(safeBlocks);
            onChange(updated);
            return;
          }
        }
      }

      // Solo intervenimos si el cursor está en el inicio (offset 0 o bloque vacío) y en el primer
      // bloque visible de la página y existe una página anterior.
      const pageLayout = pages[pageIndex];
      const firstVisible = pageLayout?.blocks.find(
        (b) => b.block.type !== 'pageBreak' && b.block.type !== 'columnBreak'
      );
      const isFirstBlock = Boolean(firstVisible && firstVisible.block.id === caret.blockId);
      const isAtStartOfFirstBlock =
        isFirstBlock &&
        firstVisible !== undefined &&
        (caret.offset === 0 || (firstVisible.text === '' && caret.offset <= 1));

      if (isAtStartOfFirstBlock && pageIndex > 0) {
        const prev = findPrevContent(pageIndex);
        if (prev.pb) {
          e.preventDefault();
          const prevBlock = prev.pb.block;
          const currentBlock = pages[pageIndex].blocks.find((b) => b.block.id === caret.blockId)?.block;

          // Caso A: mismo bloque lógico dividido entre páginas → si hay un salto suave
          // (Shift+Enter) en la frontera entre las dos partes, eliminarlo; de lo contrario,
          // mover el cursor al final de la parte anterior.
          if (currentBlock && prevBlock.id === currentBlock.id) {
            if (firstVisible.joinPrev === '\n') {
              const curLogicalIdx = safeBlocks.findIndex((b) => b.id === currentBlock.id);
              if (curLogicalIdx >= 0) {
                const fullText = safeBlocks[curLogicalIdx].text;
                const cutPos = prev.pb.text.length;
                if (fullText[cutPos] === '\n') {
                  const updated = [...safeBlocks];
                  updated[curLogicalIdx] = {
                    ...updated[curLogicalIdx],
                    text: fullText.slice(0, cutPos) + fullText.slice(cutPos + 1),
                  };
                  commitStructuralChange(updated, {
                    pageIndex: prev.pageIndex,
                    blockId: prevBlock.id,
                    partIndex: prev.pb.partIndex,
                    childElementIndex: 0,
                    offset: cutPos,
                  });
                  return;
                }
              }
            }
            placeCaretAtEndOfPageBlock({
              pageIndex: prev.pageIndex,
              blockId: prevBlock.id,
              partIndex: prev.pb.partIndex,
            });
            return;
          }

          // Caso B: bloque anterior independiente → fusionar el texto del primer
          // bloque visible de esta página con el último bloque de la página previa.
          const prevLogicalIdx = safeBlocks.findIndex((b) => b.id === prevBlock.id);
          const curLogicalIdx = safeBlocks.findIndex((b) => b.id === caret.blockId);
          if (prevLogicalIdx >= 0 && curLogicalIdx >= 0) {
            let updated = [...safeBlocks];
            const prevTextLen = updated[prevLogicalIdx].text.length;
            const mergedText = updated[prevLogicalIdx].text + updated[curLogicalIdx].text;
            updated[prevLogicalIdx] = { ...updated[prevLogicalIdx], text: mergedText };
            updated.splice(curLogicalIdx, 1);
            // Si había un pageBreak previo inmediato huérfano, retirarlo
            if (curLogicalIdx > 0 && updated[curLogicalIdx - 1]?.type === 'pageBreak') {
              updated.splice(curLogicalIdx - 1, 1);
            }
            updated = trimTrailingBreaks(updated);

            const prevPageEl = pageDomRefs.current.get(prev.pageIndex);
            const targetBlock = updated[prevLogicalIdx];
            const targetChildIdx = prevPageEl
              ? Array.from(prevPageEl.children).indexOf(
                  prevPageEl.querySelector(`[data-block-id="${targetBlock.id}"]`) as HTMLElement
                )
              : 0;

            const caretTarget: CaretLocation = {
              pageIndex: prev.pageIndex,
              blockId: targetBlock.id,
              partIndex: prev.pb.partIndex,
              childElementIndex: Math.max(0, targetChildIdx),
              offset: prevTextLen,
            };
            commitStructuralChange(updated, caretTarget);
            return;
          }
        }

        // Caso C: no hay contenido previo real y el bloque visible de esta página está vacío
        const curLogicalIdx = safeBlocks.findIndex((b) => b.id === caret.blockId);
        if (curLogicalIdx >= 0 && safeBlocks[curLogicalIdx].text === '') {
          e.preventDefault();
          let updated = [...safeBlocks];
          updated.splice(curLogicalIdx, 1);
          if (curLogicalIdx > 0 && updated[curLogicalIdx - 1]?.type === 'pageBreak') {
            updated.splice(curLogicalIdx - 1, 1);
          }
          updated = trimTrailingBreaks(updated);
          if (updated.length === 0) updated.push(makeBlock('paragraph', ''));
          const targetLogicalIdx = Math.max(0, Math.min(curLogicalIdx - 1, updated.length - 1));
          const targetBlock = updated[targetLogicalIdx];
          const caretTarget: CaretLocation = {
            pageIndex: Math.max(0, pageIndex - 1),
            blockId: targetBlock.id,
            partIndex: 0,
            childElementIndex: 0,
            offset: targetBlock.text.length,
          };
          commitStructuralChange(updated, caretTarget);
          return;
        }
      }
    }

    // ---- Delete al final de página: cruzar contenido hacia la página siguiente ----
    if (e.key === 'Delete') {
      const selD = window.getSelection();
      if (selD && !selD.isCollapsed && selD.toString().length > 0) {
        return;
      }
      const pageEl = pageDomRefs.current.get(pageIndex);
      if (!pageEl) return;
      const caret = getCaretLocation(pageEl, pageIndex);
      if (!caret) return;

      // Determinar si el caret está al final del último bloque visible de la página.
      const pageLayout = pages[pageIndex];
      const visibleBlocks = pageLayout.blocks.filter(
        (b) => b.block.type !== 'pageBreak' && b.block.type !== 'columnBreak'
      );
      if (visibleBlocks.length === 0) return;
      const lastVisible = visibleBlocks[visibleBlocks.length - 1];
      const isLastBlock = lastVisible.block.id === caret.blockId;
      const atEnd = caret.offset >= lastVisible.text.length;

      if (isLastBlock && atEnd && pageIndex < pages.length - 1) {
        const next = findNextContent(pageIndex);
        if (next.pb) {
          e.preventDefault();
          const nextBlock = next.pb.block;
          const curBlock = lastVisible.block;

          // Caso A: mismo bloque lógico dividido → mover cursor al inicio de la parte siguiente.
          if (curBlock.id === nextBlock.id) {
            const nextPageEl = pageDomRefs.current.get(next.pageIndex);
            const caretTarget: CaretLocation = {
              pageIndex: next.pageIndex,
              blockId: nextBlock.id,
              partIndex: next.pb.partIndex,
              childElementIndex: Array.from(nextPageEl?.children ?? []).indexOf(
                nextPageEl?.querySelector(`[data-block-id="${nextBlock.id}"]`) as HTMLElement
              ),
              offset: 0,
            };
            commitStructuralChange(safeBlocks, caretTarget);
            return;
          }

          // Caso B: bloque siguiente independiente → fusionar el texto del primer
          // bloque visible de la página siguiente con el último de esta página.
          const curLogicalIdx = safeBlocks.findIndex((b) => b.id === curBlock.id);
          const nextLogicalIdx = safeBlocks.findIndex((b) => b.id === nextBlock.id);
          if (curLogicalIdx >= 0 && nextLogicalIdx >= 0) {
            let updated = [...safeBlocks];
            const mergedText = updated[curLogicalIdx].text + updated[nextLogicalIdx].text;
            updated[curLogicalIdx] = { ...updated[curLogicalIdx], text: mergedText };
            updated.splice(nextLogicalIdx, 1);
            updated = trimTrailingBreaks(updated);

            const caretTarget: CaretLocation = {
              pageIndex,
              blockId: curBlock.id,
              partIndex: lastVisible.partIndex,
              childElementIndex: Array.from(pageEl.children).indexOf(
                pageEl.querySelector(`[data-block-id="${curBlock.id}"]`) as HTMLElement
              ),
              offset: mergedText.length,
            };
            commitStructuralChange(updated, caretTarget);
            return;
          }
        }
      }
    }

    // ---- Navegación continua entre páginas con flechas (estilo MS Word / Google Docs) ----
    if (
      !e.shiftKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown')
    ) {
      const selNav = window.getSelection();
      if (selNav && selNav.isCollapsed && selNav.rangeCount > 0) {
        const pageEl = pageDomRefs.current.get(pageIndex);
        const caret = pageEl ? getCaretLocation(pageEl, pageIndex) : null;
        if (pageEl && caret) {
          const pageLayout = pages[pageIndex];
          const visibleBlocks = (pageLayout?.blocks ?? []).filter(
            (b) => b.block.type !== 'pageBreak' && b.block.type !== 'columnBreak'
          );
          const firstVisible = visibleBlocks[0];
          const lastVisible = visibleBlocks[visibleBlocks.length - 1];

          // 1. ArrowLeft en el inicio absoluto de la página -> ir al final de la página anterior
          if (
            e.key === 'ArrowLeft' &&
            pageIndex > 0 &&
            firstVisible &&
            firstVisible.block.id === caret.blockId &&
            caret.partIndex === firstVisible.partIndex &&
            caret.offset === 0
          ) {
            const prev = findPrevContent(pageIndex);
            if (prev.pb) {
              e.preventDefault();
              placeCaretAtEndOfPageBlock({
                pageIndex: prev.pageIndex,
                blockId: prev.pb.block.id,
                partIndex: prev.pb.partIndex,
              });
              return;
            }
          }

          // 2. ArrowRight en el final absoluto de la página -> ir al inicio de la página siguiente
          if (
            e.key === 'ArrowRight' &&
            pageIndex < pages.length - 1 &&
            lastVisible &&
            lastVisible.block.id === caret.blockId &&
            caret.partIndex === lastVisible.partIndex &&
            caret.offset >= lastVisible.text.length
          ) {
            const next = findNextContent(pageIndex);
            if (next.pb) {
              e.preventDefault();
              placeCaretAtStartOfPageBlock({
                pageIndex: next.pageIndex,
                blockId: next.pb.block.id,
                partIndex: next.pb.partIndex,
              });
              return;
            }
          }

          // 3. ArrowUp en la primera línea visual de la página -> última línea de la página anterior
          if (
            e.key === 'ArrowUp' &&
            pageIndex > 0 &&
            firstVisible &&
            firstVisible.block.id === caret.blockId &&
            caret.partIndex === firstVisible.partIndex
          ) {
            const firstBlockEl = pageEl.querySelector(
              `[data-block-id="${firstVisible.block.id}"][data-part-index="${firstVisible.partIndex}"]`
            ) as HTMLElement | null;
            if (firstBlockEl) {
              const range = selNav.getRangeAt(0);
              const caretRect = range.getClientRects()[0] || range.getBoundingClientRect();
              const blockRect = firstBlockEl.getBoundingClientRect();
              const isOnFirstVisualLine =
                firstVisible.text === '' ||
                caret.offset === 0 ||
                !caretRect ||
                caretRect.top === 0 ||
                caretRect.top - blockRect.top < lineHeightPx * 0.75;

              if (isOnFirstVisualLine) {
                const prev = findPrevContent(pageIndex);
                if (prev.pb) {
                  const prevPageEl = pageDomRefs.current.get(prev.pageIndex);
                  const prevBlockEl = prevPageEl?.querySelector(
                    `[data-block-id="${prev.pb.block.id}"][data-part-index="${prev.pb.partIndex}"]`
                  ) as HTMLElement | null;
                  if (prevPageEl && prevBlockEl) {
                    e.preventDefault();
                    prevPageEl.focus({ preventScroll: true });
                    const prevRect = prevBlockEl.getBoundingClientRect();
                    const targetX = caretRect && caretRect.left > 0 ? caretRect.left : prevRect.left + 4;
                    const targetRange = getLineCaretRange(prevBlockEl, targetX, prevRect.bottom - 4);
                    if (targetRange) {
                      selNav.removeAllRanges();
                      selNav.addRange(targetRange);
                    } else {
                      placeCaretAtEndOfPageBlock({
                        pageIndex: prev.pageIndex,
                        blockId: prev.pb.block.id,
                        partIndex: prev.pb.partIndex,
                      });
                    }
                    const newLoc = getCaretLocation(prevPageEl, prev.pageIndex);
                    if (newLoc) activeCaretLocRef.current = newLoc;
                    reportActivePage(prev.pageIndex);
                    scrollToPageIfNeeded(prev.pageIndex, prevBlockEl, true);
                    return;
                  }
                }
              }
            }
          }

          // 4. ArrowDown en la última línea visual de la página -> primera línea de la página siguiente
          if (
            e.key === 'ArrowDown' &&
            pageIndex < pages.length - 1 &&
            lastVisible &&
            lastVisible.block.id === caret.blockId &&
            caret.partIndex === lastVisible.partIndex
          ) {
            const lastBlockEl = pageEl.querySelector(
              `[data-block-id="${lastVisible.block.id}"][data-part-index="${lastVisible.partIndex}"]`
            ) as HTMLElement | null;
            if (lastBlockEl) {
              const range = selNav.getRangeAt(0);
              const caretRect = range.getClientRects()[0] || range.getBoundingClientRect();
              const blockRect = lastBlockEl.getBoundingClientRect();
              const isOnLastVisualLine =
                lastVisible.text === '' ||
                caret.offset >= lastVisible.text.length ||
                !caretRect ||
                caretRect.bottom === 0 ||
                blockRect.bottom - caretRect.bottom < lineHeightPx * 0.75;

              if (isOnLastVisualLine) {
                const next = findNextContent(pageIndex);
                if (next.pb) {
                  const nextPageEl = pageDomRefs.current.get(next.pageIndex);
                  const nextBlockEl = nextPageEl?.querySelector(
                    `[data-block-id="${next.pb.block.id}"][data-part-index="${next.pb.partIndex}"]`
                  ) as HTMLElement | null;
                  if (nextPageEl && nextBlockEl) {
                    e.preventDefault();
                    nextPageEl.focus({ preventScroll: true });
                    const nextRect = nextBlockEl.getBoundingClientRect();
                    const targetX = caretRect && caretRect.left > 0 ? caretRect.left : nextRect.left + 4;
                    const targetRange = getLineCaretRange(nextBlockEl, targetX, nextRect.top + 4);
                    if (targetRange) {
                      selNav.removeAllRanges();
                      selNav.addRange(targetRange);
                    } else {
                      placeCaretAtStartOfPageBlock({
                        pageIndex: next.pageIndex,
                        blockId: next.pb.block.id,
                        partIndex: next.pb.partIndex,
                      });
                    }
                    const newLoc = getCaretLocation(nextPageEl, next.pageIndex);
                    if (newLoc) activeCaretLocRef.current = newLoc;
                    reportActivePage(next.pageIndex);
                    scrollToPageIfNeeded(next.pageIndex, nextBlockEl, true);
                    return;
                  }
                }
              }
            }
          }
        }
      }
    }

    // ---- Atajo Ctrl/Cmd + - para insertar raya larga de diálogo (—) ----
    if ((e.ctrlKey || e.metaKey) && (e.key === '-' || e.key === '_')) {
      e.preventDefault();
      const pageEl = pageDomRefs.current.get(pageIndex);
      if (!pageEl) return;
      const caret = getCaretLocation(pageEl, pageIndex);
      if (!caret) return;
      const blockIndex = safeBlocks.findIndex((b) => b.id === caret.blockId);
      if (blockIndex === -1) return;
      const block = safeBlocks[blockIndex];
      const before = block.text.slice(0, caret.offset);
      const after = block.text.slice(caret.offset);
      const updated = [...safeBlocks];
      updated[blockIndex] = { ...block, text: before + '— ' + after };
      activeCaretLocRef.current = {
        pageIndex,
        blockId: block.id,
        partIndex: caret.partIndex,
        childElementIndex: blockIndex,
        offset: before.length + 2,
      };
      isInternalUpdateRef.current = false;
      captureUndoState(safeBlocks);
      onChange(updated);
      return;
    }

    // ---- Auto-conversión de raya de diálogo: al teclear espacio tras "--" -> "— " ----
    if (e.key === ' ') {
      const pageEl = pageDomRefs.current.get(pageIndex);
      if (pageEl) {
        const caret = getCaretLocation(pageEl, pageIndex);
        if (caret) {
          const blockIndex = safeBlocks.findIndex((b) => b.id === caret.blockId);
          if (blockIndex >= 0) {
            const block = safeBlocks[blockIndex];
            const before = block.text.slice(0, caret.offset);
            if (before.endsWith('--')) {
              e.preventDefault();
              const prefix = before.slice(0, -2);
              const after = block.text.slice(caret.offset);
              const updated = [...safeBlocks];
              updated[blockIndex] = { ...block, text: prefix + '— ' + after };
              activeCaretLocRef.current = {
                pageIndex,
                blockId: block.id,
                partIndex: caret.partIndex,
                childElementIndex: blockIndex,
                offset: prefix.length + 2,
              };
              isInternalUpdateRef.current = false;
              captureUndoState(safeBlocks);
              onChange(updated);
              return;
            }
          }
        }
      }
    }

    // Ctrl + Enter (o Cmd + Enter) → Salto de página forzado
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;

      const range = sel.getRangeAt(0);
      const currentBlockEl = range.startContainer.parentElement?.closest('[data-block-id]') as HTMLElement | null;
      const blockId = currentBlockEl?.getAttribute('data-block-id');

      const breakBlock = makeBlock('pageBreak', '');
      const newParagraph = makeBlock('paragraph', '');

      let updated: Block[];
      if (blockId) {
        updated = insertBlockAfter(safeBlocks, blockId, breakBlock);
        updated = insertBlockAfter(updated, breakBlock.id, newParagraph);
      } else {
        updated = [...safeBlocks, breakBlock, newParagraph];
      }

      activeCaretLocRef.current = {
        pageIndex: pageIndex + 1,
        blockId: newParagraph.id,
        partIndex: 0,
        childElementIndex: 0,
        offset: 0,
      };

      isInternalUpdateRef.current = false;
      captureUndoState(safeBlocks);
      onChange(updated);
      return;
    }

    // Shift + Enter: insertar salto de línea suave (\n) dentro del bloque sin romperlo en un nuevo párrafo
    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      const pageEl = pageDomRefs.current.get(pageIndex);
      if (!pageEl) return;

      const caret = getCaretLocation(pageEl, pageIndex);
      if (!caret) return;

      const blockIndex = safeBlocks.findIndex((b) => b.id === caret.blockId);
      if (blockIndex === -1) return;
      const block = safeBlocks[blockIndex];

      const before = block.text.slice(0, caret.offset);
      const after = block.text.slice(caret.offset);

      const updated = [...safeBlocks];
      updated[blockIndex] = { ...block, text: before + '\n' + after };

      // Calcular a qué página irá la posición tras el salto de línea
      const previewPages = paginateBlocks(updated, pagOptions);
      let targetPageIndex = pageIndex;
      let targetPartIndex = 0;
      let targetOffset = 0;

      let accumulatedChars = 0;
      const targetCharOffset = before.length + 1; // justo después del \n

      for (let p = 0; p < previewPages.length; p++) {
        const found = previewPages[p].blocks.find((pb) => pb.block.id === block.id);
        if (found) {
          const partLen = found.text.length + 1;
          if (accumulatedChars + partLen >= targetCharOffset || p === previewPages.length - 1) {
            targetPageIndex = p;
            targetPartIndex = found.partIndex;
            targetOffset = Math.max(0, targetCharOffset - accumulatedChars);
            break;
          }
          accumulatedChars += partLen;
        }
      }

      activeCaretLocRef.current = {
        pageIndex: targetPageIndex,
        blockId: block.id,
        partIndex: targetPartIndex,
        childElementIndex: blockIndex,
        offset: targetOffset,
      };

      isInternalUpdateRef.current = false;
      forceDomRebuildRef.current = true;
      lastSummaryRef.current = '';
      captureUndoState(safeBlocks);
      onChange(updated);
      return;
    }

    // Enter normal (sin modificadores): dividir el bloque actual en dos en la posición del cursor
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const pageEl = pageDomRefs.current.get(pageIndex);
      if (!pageEl) return;

      const caret = getCaretLocation(pageEl, pageIndex);
      if (!caret) return;

      const blockIndex = safeBlocks.findIndex((b) => b.id === caret.blockId);
      if (blockIndex === -1) return;
      const block = safeBlocks[blockIndex];

      const before = block.text.slice(0, caret.offset);
      const after = block.text.slice(caret.offset);

      // Si el usuario presiona Enter en un elemento de lista vacío, salir de la lista y convertir a párrafo normal
      if (
        (block.type === 'bulletList' || block.type === 'numberedList') &&
        block.text.trim() === ''
      ) {
        const updated = [...safeBlocks];
        updated[blockIndex] = { ...block, type: 'paragraph' };
        activeCaretLocRef.current = {
          pageIndex,
          blockId: block.id,
          partIndex: 0,
          childElementIndex: blockIndex,
          offset: 0,
        };
        isInternalUpdateRef.current = false;
        forceDomRebuildRef.current = true;
        lastSummaryRef.current = '';
        captureUndoState(safeBlocks);
        onChange(updated);
        return;
      }

      // Heredar tipo de bloque para quote, bulletList y numberedList
      const inheritableTypes: BlockType[] = ['quote', 'bulletList', 'numberedList'];
      const inheritedType = inheritableTypes.includes(block.type) ? block.type : 'paragraph';
      const newBlock = makeBlock(inheritedType, after, block.align);
      const updated = [...safeBlocks];
      updated[blockIndex] = { ...block, text: before };
      updated.splice(blockIndex + 1, 0, newBlock);

      // Calcular a qué página irá el nuevo bloque (si excede la capacidad de la hoja)
      const previewPages = paginateBlocks(updated, pagOptions);
      let targetPageIndex = pageIndex;
      let targetPartIndex = 0;
      for (let p = 0; p < previewPages.length; p++) {
        const found = previewPages[p].blocks.find((pb) => pb.block.id === newBlock.id);
        if (found) {
          targetPageIndex = p;
          targetPartIndex = found.partIndex;
          break;
        }
      }

      activeCaretLocRef.current = {
        pageIndex: targetPageIndex,
        blockId: newBlock.id,
        partIndex: targetPartIndex,
        childElementIndex: 0,
        offset: 0,
      };

      isInternalUpdateRef.current = false;
      forceDomRebuildRef.current = true;
      lastSummaryRef.current = '';
      captureUndoState(safeBlocks);
      onChange(updated);
      return;
    }

    // Actualizar bloque activo en foco
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const blockEl = sel.anchorNode?.parentElement?.closest('[data-block-id]') as HTMLElement | null;
      if (blockEl) {
        const id = blockEl.getAttribute('data-block-id');
        if (id && onActiveBlockChange) {
          onActiveBlockChange(id);
        }
      }
    }
  };

  // Manejo de pegado (paste) inteligente: intercepta y sanitiza bloques pegados,
  // asignando nuevos IDs únicos y evitando la duplicación o fusión indebida de bloques en la página 1.
  const handlePagePaste = (e: React.ClipboardEvent<HTMLDivElement>, pageIndex: number) => {
    e.preventDefault();
    const pageEl = pageDomRefs.current.get(pageIndex);
    if (!pageEl) return;

    const pastedItems = extractPastedItems(e.clipboardData);
    if (pastedItems.length === 0) return;

    // Obtener la ubicación actual del cursor
    const caret = getCaretLocation(pageEl, pageIndex);

    let blockIndex = -1;
    let offset = 0;

    if (caret && caret.blockId) {
      blockIndex = safeBlocks.findIndex((b) => b.id === caret.blockId);
      offset = caret.offset;
    }

    // Si no se encontró el bloque por el caret, buscar el bloque correspondiente al último de la página
    if (blockIndex === -1) {
      const pageBlocks = pages[pageIndex]?.blocks;
      if (pageBlocks && pageBlocks.length > 0) {
        const lastPb = pageBlocks[pageBlocks.length - 1];
        blockIndex = safeBlocks.findIndex((b) => b.id === lastPb.block.id);
        if (blockIndex !== -1) {
          offset = safeBlocks[blockIndex].text.length;
        }
      }
    }

    // Fallback general si aún no se encuentra
    if (blockIndex === -1) {
      if (safeBlocks.length > 0) {
        blockIndex = safeBlocks.length - 1;
        offset = safeBlocks[blockIndex].text.length;
      } else {
        const newBlocks = pastedItems.map((item) => makeBlock(item.type, item.text, item.align));
        const updated = newBlocks.length > 0 ? newBlocks : [makeBlock('paragraph', '')];
        const lastBlock = updated[updated.length - 1];
        commitStructuralChange(updated, {
          pageIndex: 0,
          blockId: lastBlock.id,
          partIndex: 0,
          childElementIndex: 0,
          offset: lastBlock.text.length,
        });
        return;
      }
    }

    const currentBlock = safeBlocks[blockIndex];
    const safeOffset = Math.min(Math.max(0, offset), currentBlock.text.length);
    const before = currentBlock.text.slice(0, safeOffset);
    const after = currentBlock.text.slice(safeOffset);

    const updated = [...safeBlocks];
    let targetBlockId = currentBlock.id;
    let targetOffset = 0;

    if (pastedItems.length === 1) {
      // Caso 1: Se pega una sola línea o fragmento de texto
      const singleText = pastedItems[0].text;
      const mergedText = before + singleText + after;
      const newType = currentBlock.text.trim() === '' ? pastedItems[0].type : currentBlock.type;
      const newAlign = currentBlock.text.trim() === '' ? (pastedItems[0].align || currentBlock.align) : currentBlock.align;

      updated[blockIndex] = {
        ...currentBlock,
        type: newType,
        align: newAlign,
        text: mergedText,
      };
      targetBlockId = currentBlock.id;
      targetOffset = before.length + singleText.length;
    } else {
      // Caso 2: Se pegan múltiples bloques (e.g. todo el contenido de una hoja)
      const first = pastedItems[0];
      const last = pastedItems[pastedItems.length - 1];

      const firstType = currentBlock.text.trim() === '' ? first.type : currentBlock.type;
      const firstAlign = currentBlock.text.trim() === '' ? (first.align || currentBlock.align) : currentBlock.align;
      updated[blockIndex] = {
        ...currentBlock,
        type: firstType,
        align: firstAlign,
        text: before + first.text,
      };

      const intermediateBlocks: Block[] = [];
      for (let i = 1; i < pastedItems.length - 1; i++) {
        intermediateBlocks.push(makeBlock(pastedItems[i].type, pastedItems[i].text, pastedItems[i].align));
      }

      const lastBlock = makeBlock(last.type, last.text + after, last.align);
      intermediateBlocks.push(lastBlock);

      updated.splice(blockIndex + 1, 0, ...intermediateBlocks);

      targetBlockId = lastBlock.id;
      targetOffset = last.text.length;
    }

    // Calcular a qué página irá el cursor tras la paginación de los nuevos bloques
    const previewPages = paginateBlocks(updated, pagOptions);
    let targetPageIndex = pageIndex;
    let targetPartIndex = 0;
    for (let p = 0; p < previewPages.length; p++) {
      const found = previewPages[p].blocks.find((pb) => pb.block.id === targetBlockId);
      if (found) {
        targetPageIndex = p;
        targetPartIndex = found.partIndex;
        break;
      }
    }

    commitStructuralChange(updated, {
      pageIndex: targetPageIndex,
      blockId: targetBlockId,
      partIndex: targetPartIndex,
      childElementIndex: 0,
      offset: targetOffset,
    });
  };

  // Clic en la hoja para enfocar el área de contenido con posicionamiento inteligente
  const handlePageContainerClick = (e: React.MouseEvent<HTMLDivElement>, pageIdx: number) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().length > 0) return;

    reportActivePage(pageIdx);

    const pageContentEl = pageDomRefs.current.get(pageIdx);
    if (!pageContentEl) return;

    const target = e.target as HTMLElement;
    if (target.closest('.mention-popover-host') || target.closest('button')) return;

    pageContentEl.focus();
    setCaretFromPoint(e.clientX, e.clientY, pageContentEl);
    captureActiveCaret(pageIdx);
    captureFormatState();
  };

  // Detectar la mención o frase comentada bajo el cursor para mostrar su popover al hacer hover.
  const handleMentionMouseOver = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const span = target.closest<HTMLElement>('.mention');
    if (span) {
      cancelCommentPopover();
      const entityId = span.getAttribute('data-entity-id');
      if (!entityId) return;
      const entity = entities.find((en) => en.id === entityId);
      if (!entity) return;
      schedulePopover(span, entity);
      return;
    }

    cancelPopover();

    if (reviewMode) {
      const mark = target.closest<HTMLElement>('.comment-highlight');
      if (mark) {
        const commentId = mark.getAttribute('data-comment-id');
        const comment = commentId ? comments.find((c) => c.id === commentId && !c.resolved) : undefined;
        if (comment) {
          scheduleCommentPopover(mark, comment);
          return;
        }
      }
    }
    cancelCommentPopover();
  };

  const handleMentionMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const related = e.relatedTarget instanceof Element ? e.relatedTarget : null;
    // Si el cursor se mueve desde una mención o comentario hacia su popover, no lo cerramos.
    if (related && (related.closest<HTMLElement>('.mention-popover-host') || mentionPopover)) {
      return;
    }
    cancelPopover();
    if (related && (related.closest<HTMLElement>('.comment-popover-host') || commentPopover)) {
      return;
    }
    cancelCommentPopover();
  };

  // Clic en una mención "@Entidad" o dentro de un bloque
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const blockEl = target.closest('[data-block-id]') as HTMLElement | null;
    if (blockEl) {
      const id = blockEl.getAttribute('data-block-id');
      if (id && onActiveBlockChange) {
        onActiveBlockChange(id);
      }
    }

    const span = target.closest<HTMLElement>('.mention');
    if (!span) {
      if (target.closest<HTMLElement>('.mention-popover')) return;
      return;
    }

    const entityId = span.getAttribute('data-entity-id');
    if (!entityId) return;
    const entity = entities.find((en) => en.id === entityId);
    if (!entity) return;

    e.preventDefault();
    e.stopPropagation();
    openPopoverForSpan(span, entity);
  };

  const handleQuickCreate = useCallback(
    (name: string, type: EntityType) => {
      if (!mentionMenu) return;
      const targetBlockId = mentionMenu.blockId;
      const targetQuery = mentionMenu.query;
      const newEntity: Entity = {
        id: 'ent_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        name,
        type,
        description: `Entidad creada al vuelo desde el editor de manuscrito.`,
      };
      if (onCreateEntity) {
        onCreateEntity(name, type);
      }
      insertMentionAt(targetBlockId, targetQuery, newEntity);
    },
    [mentionMenu, onCreateEntity, insertMentionAt]
  );

  // -------------------------------------------------------------------------
  // Overlay global: popover de la mención + menú "@"
  // -------------------------------------------------------------------------
  const renderOverlays = () => (
    <>
      {/* Popover con la mini-card del codex */}
      <div
        className="mention-popover-host"
        onMouseLeave={() => cancelPopover()}
      >
        <MentionPopover
          entity={mentionPopover?.entity ?? null}
          x={mentionPopover?.x ?? 0}
          y={mentionPopover?.y ?? 0}
          onClose={closePopover}
          onOpenModal={onMentionClick}
          onOpenCodex={onOpenCodex}
        />
      </div>

      {/* Popover al pasar el mouse sobre frases comentadas (Modo Editor) */}
      {commentPopover && (
        <div
          className="comment-popover-host fixed z-50 w-72 -translate-x-1/2 -translate-y-full rounded-2xl border border-border-default bg-surface p-3 shadow-2xl font-sans text-xs text-ink-primary animate-in fade-in zoom-in-95 duration-100"
          style={{ left: commentPopover.x, top: commentPopover.y }}
          onMouseLeave={() => closeCommentPopover()}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-accent/15 text-accent">
              {({
                continuity: t.commentsCatContinuity,
                pacing: t.commentsCatPacing,
                style: t.commentsCatStyle,
                lore: t.commentsCatLore,
                general: t.commentsCatGeneral,
              } as Record<CommentCategory, string>)[commentPopover.comment.category] ?? t.commentsCatGeneral}
            </span>
            <span className="text-[10px] font-mono text-ink-tertiary">
              {new Date(commentPopover.comment.createdAt).toLocaleDateString([], {
                day: '2-digit',
                month: 'short',
              })}
            </span>
          </div>

          {commentPopover.comment.quotedText && (
            <p className="text-[11px] italic text-ink-secondary line-clamp-2 border-l-2 border-accent pl-2 mb-2">
              “{commentPopover.comment.quotedText}”
            </p>
          )}

          <p className="text-xs text-ink-primary leading-relaxed whitespace-pre-wrap wrap-break-word mb-2.5">
            {commentPopover.comment.body}
          </p>

          <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-border-default">
            {onOpenCommentsPanel && (
              <button
                type="button"
                onClick={() => {
                  onOpenCommentsPanel();
                  closeCommentPopover();
                }}
                className="px-2 py-1 rounded-lg bg-app border border-border-default hover:border-accent text-[11px] font-semibold text-ink-secondary hover:text-ink-primary flex items-center gap-1 cursor-pointer transition-colors"
              >
                <PanelRight className="w-3 h-3" />
                <span>{t.commentsViewInPanel}</span>
              </button>
            )}
            {onResolveComment && (
              <button
                type="button"
                onClick={() => {
                  onResolveComment(commentPopover.comment.id);
                  closeCommentPopover();
                }}
                className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Check className="w-3 h-3" />
                <span>{t.commentsResolveTooltip}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Píldora flotante al subrayar texto en Modo Editor */}
      {reviewMode && selectionToolbar && onCommentSelection && (
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onClick={() => {
            onCommentSelection({
              text: selectionToolbar.text,
              blockId: selectionToolbar.blockId,
              blockIds: selectionToolbar.blockIds,
            });
            setSelectionToolbar(null);
          }}
          className="comment-selection-pill fixed z-50 -translate-x-1/2 -translate-y-full px-3 py-1.5 rounded-full bg-accent hover:opacity-95 text-white text-xs font-bold shadow-xl flex items-center gap-1.5 cursor-pointer animate-in fade-in zoom-in-95 duration-100"
          style={{ left: selectionToolbar.x, top: selectionToolbar.y }}
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>{t.commentsFloatBtn}</span>
        </button>
      )}

      {/* Menú "@" de autocompletado */}
      {mentionMenu && (
        <Suspense fallback={<div className="fixed z-50 w-[260px] rounded-xl border border-[#E8E2D5] bg-[#FFFDFA] p-3 text-xs text-[#6E635B] shadow-lg">Cargando…</div>}>
          <MentionMenu
            groups={mentionGroups}
            query={mentionQuery}
            activeIndex={mentionActiveIndex}
            x={mentionMenu.x}
            y={mentionMenu.y + 4}
            onSelect={selectMentionEntity}
            onCreateEntity={handleQuickCreate}
            onHighlightChange={(i) => setMentionActiveIndex(i)}
          />
        </Suspense>
      )}
    </>
  );

  // =========================================================================
  // Vista Web Continua (sin hojas ni saltos físicos)
  // =========================================================================
  if (canvasView === 'web') {
    return (
      <div className="w-full max-w-3xl p-8 bg-[#FFFDFA] border border-[#E8E2D5] rounded-2xl shadow-xs relative">
        <div
          ref={(el) => {
            if (el) {
              pageDomRefs.current.set(0, el);
              if (!el.innerHTML) el.innerHTML = renderBlocksHtml(pages[0]?.blocks || [], entities, paperTheme, fontSize, lineSpacing, safeBlocks, comments, reviewMode, focusedCommentId);
            } else {
              pageDomRefs.current.delete(0);
            }
          }}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Área de escritura principal"
          className="w-full outline-none focus:outline-none select-text cursor-text min-h-[400px]"
          onInput={(e) => handlePageInput(0, e.currentTarget)}
          onPaste={(e) => handlePagePaste(e, 0)}
          onMouseUp={() => {
            captureActiveCaret(0);
            captureSelectedRange();
            updateSelectionFloatingPill();
          }}
          onKeyUp={() => {
            captureActiveCaret(0);
            captureSelectedRange();
            updateSelectionFloatingPill();
          }}
          onKeyDown={(e) => handlePageKeyDown(e, 0)}
          onClick={handleClick}
          onMouseOver={handleMentionMouseOver}
          onMouseLeave={handleMentionMouseLeave}
          spellCheck
          lang={language || 'es'}
        />
        {renderOverlays()}
      </div>
    );
  }

  // =========================================================================
  // Vista de Impresión: Hojas físicas estilo MS Word / Libro
  // =========================================================================
  const scaledOuterHeight = hideWhiteSpace ? 'auto' : Math.round(geo.heightPx * scale);

  // En modo 2 Páginas (Facing Pages), agrupar en pares [ [p0, p1], [p2, p3], ... ]
  const spreadPairs = React.useMemo(() => {
    if (canvasSpread !== 'double') {
      return pages.map((p, idx) => [{ page: p, index: idx }]);
    }
    const pairs: { page: PageLayout; index: number }[][] = [];
    for (let i = 0; i < pages.length; i += 2) {
      const pair = [{ page: pages[i], index: i }];
      if (i + 1 < pages.length) {
        pair.push({ page: pages[i + 1], index: i + 1 });
      }
      pairs.push(pair);
    }
    return pairs;
  }, [pages, canvasSpread]);

  return (
    <div
      ref={containerRef}
      className={`w-full py-4 select-text ${fontClass}`}
      style={{ minHeight: '100%' }}
    >
      <div className="w-full flex flex-col items-center gap-8">
        {spreadPairs.map((pair, pairIdx) => (
          <div
            key={`spread-row-${pairIdx}`}
            className={`w-full relative flex ${
              canvasSpread === 'double'
                ? 'flex-row justify-center items-start gap-6 md:gap-8 flex-nowrap'
                : 'flex-col items-center'
            }`}
            style={{
              minHeight: typeof scaledOuterHeight === 'number' ? scaledOuterHeight : undefined,
              marginBottom: hideWhiteSpace ? 4 : 8,
            }}
          >
            {pair.map(({ page, index: pageIndex }) => {
              const header = layout.header;
              const footer = layout.footer;

              return (
                <div
                  key={`sheet-wrapper-${pageIndex}`}
                  id={`sheet-wrapper-${pageIndex}`}
                  className="flex flex-col items-center select-text shrink-0 relative"
                  style={{
                    width: Math.round(geo.widthPx * scale),
                    height: scaledOuterHeight,
                  }}
                >
                  {/* Hoja de papel física fija (Letter/A4) */}
                  <div
                    className="scene-paper-sheet relative flex flex-col overflow-hidden select-text transition-colors duration-200"
                    style={{
                      width: geo.widthPx,
                      height: hideWhiteSpace ? 'auto' : geo.heightPx,
                      minHeight: hideWhiteSpace ? 0 : geo.heightPx,
                      maxHeight: hideWhiteSpace ? undefined : geo.heightPx,
                      transform: scale < 1 ? `scale(${scale})` : undefined,
                      transformOrigin: 'top center',
                      backgroundColor: themeStyle.sheetBg,
                      color: effectiveTextColor,
                      boxShadow: hideWhiteSpace
                        ? '0 1px 3px rgba(0,0,0,0.08)'
                        : themeStyle.shadow,
                      borderRadius: '4px',
                      border: `1px solid ${themeStyle.sheetBorder}`,
                    }}
                    onClick={(e) => handlePageContainerClick(e, pageIndex)}
                  >
                    {/* Capa de Encabezado (Header Zone) */}
                    {!hideWhiteSpace && (
                      <div
                        className="w-full flex items-end justify-between text-xs select-none flex-shrink-0"
                        style={{
                          height: geo.marginTopPx,
                          paddingLeft: geo.marginLeftPx + geo.gutterPx,
                          paddingRight: geo.marginRightPx,
                          paddingBottom: '10px',
                          color: themeStyle.mutedText,
                          borderBottom: `1px solid ${themeStyle.headerBorder}`,
                          backgroundColor: themeStyle.sheetBg,
                        }}
                      >
                        <span>{header ? resolveFields(header.left, page.pageNumber, pages.length) : ''}</span>
                        <span>{header ? resolveFields(header.center, page.pageNumber, pages.length) : ''}</span>
                        <span>{header ? resolveFields(header.right, page.pageNumber, pages.length) : ''}</span>
                      </div>
                    )}

                    {/* Área Útil de Contenido Principal (Content Bounding Box) */}
                    <div
                      className="w-full cursor-text select-text overflow-hidden flex-1 box-border"
                      style={{
                        height: hideWhiteSpace ? 'auto' : geo.usableHeightPx,
                        maxHeight: hideWhiteSpace ? undefined : geo.usableHeightPx,
                        paddingLeft: geo.marginLeftPx + geo.gutterPx,
                        paddingRight: geo.marginRightPx,
                        paddingTop: hideWhiteSpace ? 16 : 8,
                        paddingBottom: hideWhiteSpace ? 16 : 8,
                        boxSizing: 'border-box',
                      }}
                    >
                      {/* Contenedor Editable Único de la Página */}
                      <div
                        ref={(el) => {
                          if (el) {
                            pageDomRefs.current.set(pageIndex, el);
                            if (!el.innerHTML) {
                              el.innerHTML = renderBlocksHtml(page.blocks, entities, paperTheme, fontSize, lineSpacing, safeBlocks, comments, reviewMode, focusedCommentId);
                            }
                          } else {
                            pageDomRefs.current.delete(pageIndex);
                          }
                        }}
                        contentEditable
                        suppressContentEditableWarning
                        role="textbox"
                        aria-multiline="true"
                        aria-label={`Página ${pageIndex + 1} de ${pages.length}`}
                        data-page-index={pageIndex}
                        className={`w-full h-full outline-none focus:outline-none select-text cursor-text ${fontClass} ${fontSizeClass}`}
                        onInput={(e) => handlePageInput(pageIndex, e.currentTarget)}
                        onPaste={(e) => handlePagePaste(e, pageIndex)}
                        onMouseUp={() => {
                          captureActiveCaret(pageIndex);
                          captureSelectedRange();
                          updateSelectionFloatingPill();
                        }}
                        onKeyUp={() => {
                          captureActiveCaret(pageIndex);
                          captureSelectedRange();
                          updateSelectionFloatingPill();
                        }}
                        onKeyDown={(e) => handlePageKeyDown(e, pageIndex)}
                        onClick={handleClick}
                        onMouseOver={handleMentionMouseOver}
                        onMouseLeave={handleMentionMouseLeave}
                        spellCheck
                        lang={language || 'es'}
                        style={{
                          wordBreak: 'break-word',
                          whiteSpace: 'pre-wrap',
                          lineHeight: lineHeightValue,
                          color: effectiveTextColor,
                        }}
                      />
                    </div>

                    {/* Capa de Pie de Página (Footer Zone) */}
                    {!hideWhiteSpace && (
                      <div
                        className="w-full flex items-start justify-between text-xs select-none flex-shrink-0"
                        style={{
                          height: geo.marginBottomPx,
                          paddingLeft: geo.marginLeftPx + geo.gutterPx,
                          paddingRight: geo.marginRightPx,
                          paddingTop: '10px',
                          color: themeStyle.mutedText,
                          borderTop: `1px solid ${themeStyle.headerBorder}`,
                          backgroundColor: themeStyle.sheetBg,
                        }}
                      >
                        <span>{footer ? resolveFields(footer.left, page.pageNumber, pages.length) : ''}</span>
                        <span>
                          {footer
                            ? resolveFields(footer.center, page.pageNumber, pages.length)
                            : `Página ${page.pageNumber} de ${pages.length}`}
                        </span>
                        <span>{footer ? resolveFields(footer.right, page.pageNumber, pages.length) : ''}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {renderOverlays()}
    </div>
  );
});