import { Margins, PageOrientation, PageSize } from '../../types';

/**
 * GEOMETRÍA DE HOJA — Isekaiser
 * =============================================================================
 * Tamaños de página, orientación, márgenes y cálculo del área útil.
 * Todas las dimensiones se manejan en pulgadas y se convierten a píxeles a 96 DPI.
 */

export const DPI = 96;
export const IN_TO_PX = DPI; // 1 pulgada = 96 px

/** Convierte pulgadas a píxeles a 96 DPI. */
export const inToPx = (inches: number): number => Math.round(inches * IN_TO_PX);

/** Convierte píxeles a pulgadas. */
export const pxToIn = (px: number): number => px / IN_TO_PX;

// ---------------------------------------------------------------------------
// TAMAÑOS ESTÁNDAR DE PÁGINA (en pulgadas)
// ---------------------------------------------------------------------------
export const PAGE_SIZES: PageSize[] = [
  { id: 'letter', label: 'Carta (Letter)', widthIn: 8.5, heightIn: 11, note: 'Estándar EE.UU.' },
  { id: 'a4', label: 'A4', widthIn: 8.27, heightIn: 11.69, note: 'Estándar internacional' },
  { id: 'legal', label: 'Oficio (Legal)', widthIn: 8.5, heightIn: 14, note: 'Documentos legales' },
  { id: 'executive', label: 'Ejecutivo', widthIn: 7.25, heightIn: 10.5, note: 'Documentos ejecutivos' },
  { id: 'a3', label: 'A3', widthIn: 11.69, heightIn: 16.54, note: 'Pósters / diagramas' },
  { id: 'a5', label: 'A5', widthIn: 5.83, heightIn: 8.27, note: 'Libros de bolsillo' },
  { id: 'digest', label: 'Digest (6x9)', widthIn: 6, heightIn: 9, note: 'Novela comercial' },
  { id: 'trd', label: 'Trade (5.5x8.5)', widthIn: 5.5, heightIn: 8.5, note: 'Novela trade paperback' },
  { id: 'mass', label: 'Mass Market (4.25x6.87)', widthIn: 4.25, heightIn: 6.87, note: 'Bolsillo' },
];

export const DEFAULT_PAGE_SIZE_ID = 'a4';

export function getPageSize(id: string): PageSize {
  return PAGE_SIZES.find((p) => p.id === id) ?? PAGE_SIZES[0];
}

export function getPageSizeLabel(id: string, lang: 'es' | 'en' | 'fr' | 'it' | 'pt'): string {
  const size = PAGE_SIZES.find((p) => p.id === id);
  if (!size) return lang === 'es' ? 'Carta' : 'Letter';
  switch (id) {
    case 'letter':
      return lang === 'es' ? 'Carta (Letter)' : lang === 'fr' ? 'Lettre (US)' : 'Letter (US)';
    case 'legal':
      return lang === 'es' ? 'Oficio (Legal)' : 'Legal (US)';
    case 'executive':
      return lang === 'es' ? 'Ejecutivo' : lang === 'it' ? 'Executive' : 'Executive';
    default:
      return size.label;
  }
}

// ---------------------------------------------------------------------------
// MÁRGENES — preajustes (en pulgadas)
// ---------------------------------------------------------------------------
export const MARGIN_PRESETS: Record<string, Margins> = {
  normal: { top: 1, bottom: 1, left: 1, right: 1, gutter: 0, preset: 'normal' },
  narrow: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5, gutter: 0, preset: 'narrow' },
  moderate: { top: 1, bottom: 1, left: 0.75, right: 0.75, gutter: 0, preset: 'moderate' },
  wide: { top: 1, bottom: 1, left: 2, right: 2, gutter: 0, preset: 'wide' },
  mirrored: { top: 1, bottom: 1, left: 1, right: 0.75, gutter: 0, preset: 'mirrored' },
};

export const DEFAULT_MARGINS: Margins = MARGIN_PRESETS.normal;

// ---------------------------------------------------------------------------
// CÁLCULO DE ÁREA ÚTIL
// ---------------------------------------------------------------------------
export interface SheetGeometry {
  widthPx: number;
  heightPx: number;
  usableWidthPx: number;
  usableHeightPx: number;
  marginTopPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  marginRightPx: number;
  gutterPx: number;
}

/**
 * Calcula la geometría de una hoja según tamaño, orientación y márgenes.
 * El gutter se suma al margen interior (izquierdo en portrait).
 */
export function computeGeometry(
  pageSize: PageSize,
  orientation: PageOrientation,
  margins: Margins,
): SheetGeometry {
  const widthIn = orientation === 'landscape' ? pageSize.heightIn : pageSize.widthIn;
  const heightIn = orientation === 'landscape' ? pageSize.widthIn : pageSize.heightIn;

  const widthPx = inToPx(widthIn);
  const heightPx = inToPx(heightIn);

  const marginTopPx = inToPx(margins.top);
  const marginBottomPx = inToPx(margins.bottom);
  const marginLeftPx = inToPx(margins.left);
  const marginRightPx = inToPx(margins.right);
  const gutterPx = inToPx(margins.gutter);

  const usableWidthPx = widthPx - (marginLeftPx + marginRightPx + gutterPx);
  const usableHeightPx = heightPx - (marginTopPx + marginBottomPx);

  return {
    widthPx,
    heightPx,
    usableWidthPx,
    usableHeightPx,
    marginTopPx,
    marginBottomPx,
    marginLeftPx,
    marginRightPx,
    gutterPx,
  };
}

/** Aplica la orientación a un tamaño (transpone si landscape). */
export function applyOrientation(size: PageSize, orientation: PageOrientation): PageSize {
  if (orientation === 'landscape') {
    return { ...size, widthIn: size.heightIn, heightIn: size.widthIn };
  }
  return size;
}