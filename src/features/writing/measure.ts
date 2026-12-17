import { Block, BlockAlign, BlockType } from '../../types';

/**
 * MEDIDOR DOM DE BLOQUES — Isekaiser
 * =============================================================================
 * Mide los bloques con el MISMO HTML, clases, fuente, interlineado y ancho que
 * usa la hoja real. Así el paginador ya no "adivina" cuántos caracteres caben
 * por línea ni usa valores fijos.
 *
 * Garantías críticas:
 * - Un bloque o línea (incluso vacío o con solo <br>) NUNCA mide 0px.
 * - Siempre respeta como mínimo el line-height configurado (22px, 28px o 36px).
 * - En hojas Legal, Carta o A4, cuando el acumulado excede el alto útil,
 *   fuerza el corte y pasa a la página siguiente sin desbordar.
 */

export interface BlockMeasurerConfig {
  /** Clave única de la configuración (fuente, tamaño, interlineado, ancho, entidades…). */
  configKey: string;
  /** Ancho útil del área de texto de la hoja, en px. */
  widthPx: number;
  /** Clases del contenedor editable (familia y tamaño de fuente). */
  containerClass: string;
  /** line-height del contenedor editable (p. ej. "28px"). */
  lineHeight: string;
  /** Caracteres aproximados por línea como resguardo. */
  charsPerLine: number;
  /** Etiqueta HTML usada para cada tipo de bloque. */
  blockTag: (type: BlockType) => string;
  /** Clases CSS del bloque (idénticas a las de la hoja real). */
  blockClass: (type: BlockType, align: BlockAlign) => string;
  /** HTML interno del bloque (escape + menciones + `<br>`), idéntico al de la hoja real. */
  renderInner: (text: string) => string;
}

export interface BlockMeasurer {
  readonly configKey: string;
  blockHeight(block: Block, text: string): number;
  splitOffset(block: Block, text: string, availablePx: number): number;
}

interface LineInfo {
  unitOffsets: number[];
  unitLines: number[];
  totalLines: number;
  lineHeightPx: number;
  chromeTop: number;
  chromeBottom: number;
}

let sharedHost: HTMLDivElement | null = null;
let sharedHostKey = '';

function getHost(cfg: BlockMeasurerConfig): HTMLDivElement {
  if (!sharedHost || !sharedHost.isConnected) {
    sharedHost = document.createElement('div');
    sharedHost.setAttribute('aria-hidden', 'true');
    sharedHost.setAttribute('data-isekaiser-measurer', '');
    const s = sharedHost.style;
    s.position = 'fixed';
    s.left = '-9999px';
    s.top = '0';
    s.visibility = 'hidden';
    s.pointerEvents = 'none';
    s.whiteSpace = 'pre-wrap';
    s.wordBreak = 'break-word';
    s.boxSizing = 'border-box';
    document.body.appendChild(sharedHost);
    sharedHostKey = '';
  }
  if (sharedHostKey !== cfg.configKey) {
    sharedHost.className = cfg.containerClass;
    sharedHost.style.width = `${cfg.widthPx}px`;
    sharedHost.style.maxWidth = `${cfg.widthPx}px`;
    sharedHost.style.lineHeight = cfg.lineHeight;
    sharedHostKey = cfg.configKey;
  }
  return sharedHost;
}

const px = (v: string): number => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const MAX_CACHE = 4000;

export function createBlockMeasurer(cfg: BlockMeasurerConfig): BlockMeasurer | null {
  if (typeof document === 'undefined' || !document.body) return null;

  const heightCache = new Map<string, number>();
  const lineCache = new Map<string, LineInfo>();

  const keyOf = (block: Block, text: string) => `${block.type}|${block.align || 'left'}|${text}`;

  const mount = (block: Block, text: string): HTMLElement => {
    const host = getHost(cfg);
    const align = block.align || 'left';
    const el = document.createElement(cfg.blockTag(block.type));
    el.className = cfg.blockClass(block.type, align);
    el.style.textAlign = align;
    el.style.lineHeight = cfg.lineHeight;
    el.style.wordBreak = 'break-word';
    el.style.whiteSpace = 'pre-wrap';
    el.style.boxSizing = 'border-box';

    if (block.type === 'heading1') {
      el.style.marginTop = '6px';
      el.style.marginBottom = '6px';
    } else if (block.type === 'heading2') {
      el.style.marginTop = '4px';
      el.style.marginBottom = '4px';
    } else if (block.type === 'quote') {
      el.style.paddingTop = '4px';
      el.style.paddingBottom = '4px';
    }

    if (block.type === 'numberedList') el.setAttribute('data-list-number', '1');
    el.innerHTML = text ? cfg.renderInner(text) || '<br>' : '<br>';
    host.replaceChildren(el);
    return el;
  };

  const blockHeight = (block: Block, text: string): number => {
    if (block.type === 'pageBreak' || block.type === 'columnBreak') return 0;
    const key = keyOf(block, text);
    const cached = heightCache.get(key);
    if (cached !== undefined) return cached;

    const el = mount(block, text);
    const cs = getComputedStyle(el);
    let h = el.getBoundingClientRect().height + px(cs.marginTop) + px(cs.marginBottom);

    const minLineH = px(cs.lineHeight) || px(cfg.lineHeight) || 28;

    if (h > 0) {
      // En el navegador real: getBoundingClientRect() mide físicamente el bloque con exactitud milimétrica.
      // Como mínimo, cualquier bloque (incluso vacío con solo <br>) ocupa al menos una línea útil.
      h = Math.max(h, minLineH + px(cs.marginTop) + px(cs.marginBottom));
    } else {
      // Fallback para entornos donde el DOM no devuelve dimensiones (p. ej. SSR o tests headless)
      const explicitLines = Math.max(1, text ? text.split('\n').length : 1);
      const estimatedVisualLines = Math.max(
        explicitLines,
        text && cfg.charsPerLine > 0 ? Math.ceil(text.length / cfg.charsPerLine) : 1
      );
      h = estimatedVisualLines * minLineH + px(cs.marginTop) + px(cs.marginBottom);
    }

    if (heightCache.size > MAX_CACHE) heightCache.clear();
    heightCache.set(key, h);
    return h;
  };

  const computeLines = (block: Block, text: string): LineInfo => {
    const key = keyOf(block, text);
    const cached = lineCache.get(key);
    if (cached) return cached;

    const el = mount(block, text);
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const borderTop = px(cs.borderTopWidth);
    const paddingTop = px(cs.paddingTop);
    const borderBottom = px(cs.borderBottomWidth);
    const paddingBottom = px(cs.paddingBottom);
    let lineHeightPx = px(cs.lineHeight);
    if (lineHeightPx <= 0) lineHeightPx = px(cfg.lineHeight) || 28;

    const contentTop = rect.top + borderTop + paddingTop;
    const contentHeight = Math.max(lineHeightPx, rect.height - borderTop - paddingTop - borderBottom - paddingBottom);
    const totalLines = Math.max(1, Math.round(contentHeight / lineHeightPx));

    const unitOffsets: number[] = [];
    const unitLines: number[] = [];
    const range = document.createRange();
    let offset = 0;

    const lineOfRect = (r: DOMRect): number => {
      const mid = (r.top + r.bottom) / 2;
      return Math.max(0, Math.floor((mid - contentTop) / lineHeightPx));
    };

    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const len = node.textContent?.length ?? 0;
        for (let i = 0; i < len; i++) {
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rects = range.getClientRects();
          if (rects.length > 0) {
            unitOffsets.push(offset);
            unitLines.push(lineOfRect(rects[0] as DOMRect));
          }
          offset += 1;
        }
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const elNode = node as HTMLElement;
      if (elNode.tagName === 'BR') {
        offset += 1;
        return;
      }
      if (elNode.classList.contains('mention')) {
        const r = elNode.getClientRects();
        if (r.length > 0) {
          unitOffsets.push(offset);
          unitLines.push(lineOfRect(r[0] as DOMRect));
        }
        offset += elNode.textContent?.length ?? 0;
        return;
      }
      node.childNodes.forEach(walk);
    };
    el.childNodes.forEach(walk);

    const info: LineInfo = {
      unitOffsets,
      unitLines,
      totalLines,
      lineHeightPx,
      chromeTop: px(cs.marginTop) + borderTop + paddingTop,
      chromeBottom: paddingBottom + borderBottom,
    };
    if (lineCache.size > MAX_CACHE / 4) lineCache.clear();
    lineCache.set(key, info);
    return info;
  };

  const splitOffset = (block: Block, text: string, availablePx: number): number => {
    if (!text) return 0;
    const minLineH = px(cfg.lineHeight) || 28;
    const fitLines = Math.floor((availablePx + 0.5) / minLineH);
    if (fitLines <= 0) return 0;

    const info = computeLines(block, text);
    if (info && info.unitLines.length > 0) {
      if (fitLines >= info.totalLines) return text.length;
      for (let i = 0; i < info.unitLines.length; i++) {
        if (info.unitLines[i] >= fitLines) return info.unitOffsets[i];
      }
    }

    // Resguardo por caracteres si el DOM no entregó rangos
    const charsPerLine = cfg.charsPerLine > 0 ? cfg.charsPerLine : Math.max(15, Math.floor(cfg.widthPx / 9.2));
    const targetChars = fitLines * charsPerLine;
    return Math.min(text.length, Math.max(1, targetChars));
  };

  return { configKey: cfg.configKey, blockHeight, splitOffset };
}
